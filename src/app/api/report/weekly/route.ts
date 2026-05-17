import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings, weeklyReports, users } from "@/lib/db/schema";
import { eq, and, gte, lte, sql, desc } from "drizzle-orm";
import { startOfWeek, endOfWeek, subDays, format } from "date-fns";
import { sendWeeklyReportEmail } from "@/lib/resend";

// POST for on-demand generation from the UI
export async function POST(request: Request) {
  return generateReport(request);
}

// GET for cron jobs
export async function GET(request: Request) {
  return generateReport(request);
}

async function generateReport(request: Request) {
  const session = await auth();

  // Allow cron job without auth (check for cron secret header)
  const isCron =
    request.headers.get("authorization") ===
    `Bearer ${process.env.CRON_SECRET}`;
  const userId = session?.user?.id;

  if (!userId && !isCron) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // If cron, process all users; otherwise just the current user
    const targetUsers = isCron
      ? await db.select().from(users)
      : [
          (
            await db
              .select()
              .from(users)
              .where(eq(users.id, userId!))
          )[0],
        ];

    const reports = [];

    for (const user of targetUsers) {
      if (!user) continue;
      const now = new Date();
      const weekStart = startOfWeek(now, { weekStartsOn: 1 });
      const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

      const userMeetings = await db
        .select()
        .from(meetings)
        .where(
          and(
            eq(meetings.userId, user.id),
            gte(meetings.startTime, weekStart),
            lte(meetings.startTime, weekEnd)
          )
        )
        .orderBy(desc(meetings.estimatedCost));

      const totalMeetings = userMeetings.length;
      const totalHours =
        userMeetings.reduce((sum, m) => sum + m.durationMinutes, 0) / 60;
      const totalCost = userMeetings.reduce(
        (sum, m) => sum + parseFloat(m.estimatedCost || "0"),
        0
      );

      // Get ratings for these meetings
      const meetingIds = userMeetings.map((m) => m.id);
      let avgRating: number | null = null;
      let couldBeEmailCount = 0;
      let pctUnnecessary: number | null = null;

      if (meetingIds.length > 0) {
        const meetingRatings = await db
          .select()
          .from(ratings)
          .where(eq(ratings.userId, user.id));

        const relevantRatings = meetingRatings.filter((r) =>
          meetingIds.includes(r.meetingId)
        );

        if (relevantRatings.length > 0) {
          avgRating =
            relevantRatings.reduce((sum, r) => sum + r.score, 0) /
            relevantRatings.length;
          couldBeEmailCount = relevantRatings.filter(
            (r) => r.couldBeEmail
          ).length;
          pctUnnecessary = (couldBeEmailCount / relevantRatings.length) * 100;
        }
      }

      const topCostlyMeetings = userMeetings.slice(0, 5).map((m) => ({
        title: m.title || "Untitled",
        cost: parseFloat(m.estimatedCost || "0"),
      }));

      // Compute cost by meeting type
      const costByTypeMap = new Map<string, { count: number; cost: number }>();
      for (const m of userMeetings) {
        const type = m.meetingType || "unclassified";
        const entry = costByTypeMap.get(type) || { count: 0, cost: 0 };
        entry.count += 1;
        entry.cost += parseFloat(m.estimatedCost || "0");
        costByTypeMap.set(type, entry);
      }
      const costByType = Array.from(costByTypeMap.entries())
        .map(([type, data]) => ({
          type,
          count: data.count,
          cost: Math.round(data.cost * 100) / 100,
        }))
        .sort((a, b) => b.cost - a.cost);

      // Find top recommendation: most expensive recurring meeting with avg rating < 2.5
      let topRecommendation: { title: string; monthlyCost: number; avgRating: number; action: string } | null = null;
      if (meetingIds.length > 0) {
        const recurringByTitle = new Map<string, { totalCost: number; ratings: number[]; count: number }>();
        for (const m of userMeetings) {
          if (!m.isRecurring) continue;
          const key = m.title || "Untitled";
          const entry = recurringByTitle.get(key) || { totalCost: 0, ratings: [], count: 0 };
          entry.totalCost += parseFloat(m.estimatedCost || "0");
          entry.count += 1;
          recurringByTitle.set(key, entry);
        }

        // Attach ratings
        const meetingRatingsForRec = await db
          .select()
          .from(ratings)
          .where(eq(ratings.userId, user.id));
        const relevantForRec = meetingRatingsForRec.filter((r) => meetingIds.includes(r.meetingId));
        // Map meeting id -> title for rating lookup
        const meetingTitleMap = new Map(userMeetings.map((m) => [m.id, m.title || "Untitled"]));
        for (const r of relevantForRec) {
          const title = meetingTitleMap.get(r.meetingId);
          if (!title) continue;
          const entry = recurringByTitle.get(title);
          if (entry) {
            entry.ratings.push(r.score);
          }
        }

        // Find the most expensive with avg < 2.5
        let bestCandidate: { title: string; monthlyCost: number; avgRating: number } | null = null;
        for (const [title, data] of recurringByTitle) {
          if (data.ratings.length === 0) continue;
          const avg = data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length;
          if (avg < 2.5) {
            // Extrapolate monthly cost from weekly
            const monthlyCost = data.totalCost * 4;
            if (!bestCandidate || monthlyCost > bestCandidate.monthlyCost) {
              bestCandidate = { title, monthlyCost: Math.round(monthlyCost * 100) / 100, avgRating: Math.round(avg * 100) / 100 };
            }
          }
        }

        if (bestCandidate) {
          topRecommendation = {
            ...bestCandidate,
            action: `Consider canceling "${bestCandidate.title}" to save $${bestCandidate.monthlyCost}/month`,
          };
        }
      }

      // Save to weekly_reports
      const [report] = await db
        .insert(weeklyReports)
        .values({
          userId: user.id,
          teamId: user.teamId,
          weekStart: format(weekStart, "yyyy-MM-dd"),
          totalMeetings,
          totalHours: totalHours.toFixed(2),
          totalCost: totalCost.toFixed(2),
          avgRating: avgRating?.toFixed(2) ?? null,
          pctUnnecessary: pctUnnecessary?.toFixed(2) ?? null,
          couldBeEmailCount,
          topCostlyMeetings,
        })
        .returning();

      // Send email if not cron (for cron we batch)
      if (user.email) {
        try {
          await sendWeeklyReportEmail(user.email, {
            userName: user.name || "there",
            totalMeetings,
            totalHours,
            totalCost,
            avgRating,
            couldBeEmailCount,
            topCostlyMeetings,
            weekStart: format(weekStart, "MMM d, yyyy"),
          });
        } catch (e) {
          console.error(`Failed to send report email to ${user.email}:`, e);
        }
      }

      reports.push({
        userId: user.id,
        totalMeetings,
        totalHours,
        totalCost,
        avgRating,
        couldBeEmailCount,
        topCostlyMeetings,
        costByType,
        topRecommendation,
      });
    }

    return NextResponse.json(
      reports.length === 1 ? reports[0] : { processed: reports.length }
    );
  } catch (error) {
    console.error("Report generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate report" },
      { status: 500 }
    );
  }
}
