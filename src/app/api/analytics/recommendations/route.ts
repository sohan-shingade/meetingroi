import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings } from "@/lib/db/schema";
import { eq, and, gte } from "drizzle-orm";
import { subDays } from "date-fns";
import { generateRecommendations } from "@/lib/recommendation-engine";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sixtyDaysAgo = subDays(new Date(), 60);

    // Fetch meetings from the past 60 days
    const userMeetings = await db
      .select({
        id: meetings.id,
        title: meetings.title,
        isRecurring: meetings.isRecurring,
        estimatedCost: meetings.estimatedCost,
        durationMinutes: meetings.durationMinutes,
        startTime: meetings.startTime,
        attendeeCount: meetings.attendeeCount,
      })
      .from(meetings)
      .where(
        and(
          eq(meetings.userId, session.user.id),
          gte(meetings.startTime, sixtyDaysAgo),
          eq(meetings.dismissed, false)
        )
      );

    if (userMeetings.length === 0) {
      return NextResponse.json({
        recommendations: [],
        totalMonthlySavings: 0,
        totalAnnualSavings: 0,
      });
    }

    // Fetch ratings for these meetings
    const meetingIds = userMeetings.map((m) => m.id);
    const userRatings = await db
      .select({
        meetingId: ratings.meetingId,
        score: ratings.score,
        couldBeEmail: ratings.couldBeEmail,
        hadAgenda: ratings.hadAgenda,
      })
      .from(ratings)
      .where(eq(ratings.userId, session.user.id));

    // Filter to only relevant ratings
    const relevantRatings = userRatings.filter((r) =>
      meetingIds.includes(r.meetingId)
    );

    const recommendations = generateRecommendations(
      userMeetings.map((m) => ({
        ...m,
        title: m.title,
        isRecurring: m.isRecurring ?? false,
        estimatedCost: m.estimatedCost,
      })),
      relevantRatings.map((r) => ({
        ...r,
        couldBeEmail: r.couldBeEmail ?? false,
        hadAgenda: r.hadAgenda ?? null,
      }))
    );

    const totalMonthlySavings = recommendations.reduce(
      (sum, r) => sum + r.monthlySavings,
      0
    );
    const totalAnnualSavings = recommendations.reduce(
      (sum, r) => sum + r.annualSavings,
      0
    );

    return NextResponse.json({
      recommendations,
      totalMonthlySavings: Math.round(totalMonthlySavings * 100) / 100,
      totalAnnualSavings: Math.round(totalAnnualSavings * 100) / 100,
    });
  } catch (error) {
    console.error("Recommendations error:", error);
    return NextResponse.json(
      { error: "Failed to generate recommendations" },
      { status: 500 }
    );
  }
}
