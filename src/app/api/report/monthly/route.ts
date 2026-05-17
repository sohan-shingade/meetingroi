import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings } from "@/lib/db/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import {
  startOfMonth,
  endOfMonth,
  subMonths,
  parseISO,
  format,
} from "date-fns";
import { generateRecommendations } from "@/lib/recommendation-engine";

export async function GET(request: NextRequest) {
  return generateMonthlyReport(request);
}

export async function POST(request: NextRequest) {
  return generateMonthlyReport(request);
}

async function generateMonthlyReport(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get("month"); // YYYY-MM

    const targetDate = monthParam
      ? parseISO(`${monthParam}-01`)
      : new Date();

    const monthStart = startOfMonth(targetDate);
    const monthEnd = endOfMonth(targetDate);
    const prevMonthStart = startOfMonth(subMonths(targetDate, 1));
    const prevMonthEnd = endOfMonth(subMonths(targetDate, 1));

    // Current month meetings
    const currentMeetings = await db
      .select()
      .from(meetings)
      .where(
        and(
          eq(meetings.userId, session.user.id),
          gte(meetings.startTime, monthStart),
          lte(meetings.startTime, monthEnd),
          eq(meetings.dismissed, false)
        )
      )
      .orderBy(desc(meetings.estimatedCost));

    // Previous month meetings
    const prevMeetings = await db
      .select()
      .from(meetings)
      .where(
        and(
          eq(meetings.userId, session.user.id),
          gte(meetings.startTime, prevMonthStart),
          lte(meetings.startTime, prevMonthEnd),
          eq(meetings.dismissed, false)
        )
      );

    // Get all ratings for current user
    const userRatings = await db
      .select()
      .from(ratings)
      .where(eq(ratings.userId, session.user.id));

    const currentMeetingIds = new Set(currentMeetings.map((m) => m.id));
    const prevMeetingIds = new Set(prevMeetings.map((m) => m.id));

    const currentRatings = userRatings.filter((r) =>
      currentMeetingIds.has(r.meetingId)
    );
    const prevRatings = userRatings.filter((r) =>
      prevMeetingIds.has(r.meetingId)
    );

    // Current month stats
    const totalMeetings = currentMeetings.length;
    const totalHours =
      currentMeetings.reduce((sum, m) => sum + m.durationMinutes, 0) / 60;
    const totalCost = currentMeetings.reduce(
      (sum, m) => sum + parseFloat(m.estimatedCost || "0"),
      0
    );

    let avgRating: number | null = null;
    if (currentRatings.length > 0) {
      avgRating =
        currentRatings.reduce((sum, r) => sum + r.score, 0) /
        currentRatings.length;
    }

    // Previous month stats
    const prevTotalMeetings = prevMeetings.length;
    const prevTotalHours =
      prevMeetings.reduce((sum, m) => sum + m.durationMinutes, 0) / 60;
    const prevTotalCost = prevMeetings.reduce(
      (sum, m) => sum + parseFloat(m.estimatedCost || "0"),
      0
    );

    let prevAvgRating: number | null = null;
    if (prevRatings.length > 0) {
      prevAvgRating =
        prevRatings.reduce((sum, r) => sum + r.score, 0) /
        prevRatings.length;
    }

    // Month-over-month changes
    const costChange =
      prevTotalCost > 0
        ? ((totalCost - prevTotalCost) / prevTotalCost) * 100
        : null;
    const meetingsChange =
      prevTotalMeetings > 0
        ? ((totalMeetings - prevTotalMeetings) / prevTotalMeetings) * 100
        : null;
    const hoursChange =
      prevTotalHours > 0
        ? ((totalHours - prevTotalHours) / prevTotalHours) * 100
        : null;
    const ratingChange =
      avgRating !== null && prevAvgRating !== null && prevAvgRating > 0
        ? ((avgRating - prevAvgRating) / prevAvgRating) * 100
        : null;

    // Best meeting: highest rating with cost > $50
    const ratingsByMeetingId = new Map<
      string,
      { score: number; couldBeEmail: boolean }
    >();
    for (const r of currentRatings) {
      ratingsByMeetingId.set(r.meetingId, {
        score: r.score,
        couldBeEmail: r.couldBeEmail ?? false,
      });
    }

    let bestMeeting: {
      title: string;
      cost: number;
      rating: number;
    } | null = null;
    let worstMeeting: {
      title: string;
      cost: number;
      rating: number;
    } | null = null;

    for (const m of currentMeetings) {
      const r = ratingsByMeetingId.get(m.id);
      if (!r) continue;
      const cost = parseFloat(m.estimatedCost || "0");

      if (cost > 50) {
        if (!bestMeeting || r.score > bestMeeting.rating) {
          bestMeeting = {
            title: m.title || "Untitled",
            cost,
            rating: r.score,
          };
        }
      }

      if (cost > 100) {
        if (!worstMeeting || r.score < worstMeeting.rating) {
          worstMeeting = {
            title: m.title || "Untitled",
            cost,
            rating: r.score,
          };
        }
      }
    }

    // Could be email stats
    const couldBeEmailCount = currentRatings.filter(
      (r) => r.couldBeEmail
    ).length;
    const couldBeEmailMeetingIds = currentRatings
      .filter((r) => r.couldBeEmail)
      .map((r) => r.meetingId);
    const couldBeEmailSavings = currentMeetings
      .filter((m) => couldBeEmailMeetingIds.includes(m.id))
      .reduce((sum, m) => sum + parseFloat(m.estimatedCost || "0"), 0);

    // Meeting type breakdown
    const typeBreakdown = new Map<
      string,
      { count: number; cost: number; hours: number }
    >();
    for (const m of currentMeetings) {
      const type = m.meetingType || "unclassified";
      const entry = typeBreakdown.get(type) || {
        count: 0,
        cost: 0,
        hours: 0,
      };
      entry.count += 1;
      entry.cost += parseFloat(m.estimatedCost || "0");
      entry.hours += m.durationMinutes / 60;
      typeBreakdown.set(type, entry);
    }

    const costByType = Array.from(typeBreakdown.entries())
      .map(([type, data]) => ({
        type,
        count: data.count,
        cost: Math.round(data.cost * 100) / 100,
        hours: Math.round(data.hours * 10) / 10,
      }))
      .sort((a, b) => b.cost - a.cost);

    // Top 3 recommendations
    const recommendations = generateRecommendations(
      currentMeetings.map((m) => ({
        id: m.id,
        title: m.title,
        isRecurring: m.isRecurring ?? false,
        estimatedCost: m.estimatedCost,
        durationMinutes: m.durationMinutes,
        startTime: m.startTime,
        attendeeCount: m.attendeeCount,
      })),
      currentRatings.map((r) => ({
        meetingId: r.meetingId,
        score: r.score,
        couldBeEmail: r.couldBeEmail ?? false,
        hadAgenda: r.hadAgenda ?? null,
      }))
    );

    const topRecommendations = recommendations.slice(0, 3);
    const recommendationSavings = topRecommendations.reduce(
      (sum, r) => sum + r.monthlySavings,
      0
    );

    return NextResponse.json({
      month: format(monthStart, "yyyy-MM"),
      monthLabel: format(monthStart, "MMMM yyyy"),
      totalMeetings,
      totalHours: Math.round(totalHours * 10) / 10,
      totalCost: Math.round(totalCost * 100) / 100,
      avgRating: avgRating ? Math.round(avgRating * 100) / 100 : null,
      changes: {
        cost: costChange ? Math.round(costChange * 10) / 10 : null,
        meetings: meetingsChange
          ? Math.round(meetingsChange * 10) / 10
          : null,
        hours: hoursChange ? Math.round(hoursChange * 10) / 10 : null,
        rating: ratingChange ? Math.round(ratingChange * 10) / 10 : null,
      },
      bestMeeting,
      worstMeeting,
      couldBeEmail: {
        count: couldBeEmailCount,
        estimatedSavings: Math.round(couldBeEmailSavings * 100) / 100,
      },
      costByType,
      patternsDetected: recommendations.length,
      topRecommendations: topRecommendations.map((r) => ({
        action: r.action,
        title: r.title,
        description: r.description,
        monthlySavings: r.monthlySavings,
      })),
      totalRecommendationSavings:
        Math.round(recommendationSavings * 100) / 100,
    });
  } catch (error) {
    console.error("Monthly report error:", error);
    return NextResponse.json(
      { error: "Failed to generate monthly report" },
      { status: 500 }
    );
  }
}
