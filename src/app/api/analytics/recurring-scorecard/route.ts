import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings } from "@/lib/db/schema";
import { eq, and, gte, desc } from "drizzle-orm";
import { startOfWeek, subWeeks, subDays, format } from "date-fns";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const sixtyDaysAgo = subDays(now, 60);

  // Fetch all recurring meetings in the past 60 days
  const recurringMeetings = await db
    .select()
    .from(meetings)
    .where(
      and(
        eq(meetings.userId, session.user.id),
        eq(meetings.isRecurring, true),
        gte(meetings.startTime, sixtyDaysAgo)
      )
    )
    .orderBy(desc(meetings.startTime));

  if (recurringMeetings.length === 0) {
    return NextResponse.json({ meetings: [] });
  }

  // Collect all meeting IDs for ratings lookup
  const meetingIds = recurringMeetings.map((m) => m.id);

  // Fetch all ratings for these meetings
  const allRatings = await db
    .select()
    .from(ratings)
    .where(eq(ratings.userId, session.user.id));

  const ratingsMap = new Map<string, typeof allRatings>();
  for (const r of allRatings) {
    if (meetingIds.includes(r.meetingId)) {
      const arr = ratingsMap.get(r.meetingId) || [];
      arr.push(r);
      ratingsMap.set(r.meetingId, arr);
    }
  }

  // Group meetings by title (case-insensitive trim)
  const groups = new Map<
    string,
    typeof recurringMeetings
  >();

  for (const m of recurringMeetings) {
    const key = (m.title || "Untitled").trim().toLowerCase();
    const arr = groups.get(key) || [];
    arr.push(m);
    groups.set(key, arr);
  }

  // Build 8 weekly buckets
  const weekBuckets: { start: Date; end: Date; label: string }[] = [];
  for (let i = 7; i >= 0; i--) {
    const weekStart = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
    const weekEnd = startOfWeek(subWeeks(now, i - 1), { weekStartsOn: 1 });
    weekBuckets.push({
      start: weekStart,
      end: weekEnd,
      label: format(weekStart, "MMM d"),
    });
  }

  const result = [];

  for (const [, groupMeetings] of groups) {
    const totalCost = groupMeetings.reduce(
      (sum, m) => sum + parseFloat(m.estimatedCost || "0"),
      0
    );
    const occurrencesPerMonth = groupMeetings.length / 2; // 60 days ~ 2 months
    const monthlyCost = totalCost / 2;
    const yearlyCost = monthlyCost * 12;

    // Gather all ratings for this group
    const groupRatings: { score: number; couldBeEmail: boolean | null; ratedAt: Date }[] = [];
    for (const m of groupMeetings) {
      const mRatings = ratingsMap.get(m.id);
      if (mRatings) {
        for (const r of mRatings) {
          groupRatings.push({
            score: r.score,
            couldBeEmail: r.couldBeEmail,
            ratedAt: r.ratedAt,
          });
        }
      }
    }

    // Split ratings into 8 weekly buckets
    const weeklyRatings = weekBuckets.map((bucket) => {
      const bucketRatings = groupRatings.filter(
        (r) => r.ratedAt >= bucket.start && r.ratedAt < bucket.end
      );
      const avg =
        bucketRatings.length > 0
          ? bucketRatings.reduce((s, r) => s + r.score, 0) / bucketRatings.length
          : null;
      return {
        week: bucket.label,
        avgRating: avg !== null ? Math.round(avg * 10) / 10 : null,
      };
    });

    // Current avg rating = last 2 weeks (buckets 6,7)
    const recentRatings = groupRatings.filter(
      (r) => r.ratedAt >= weekBuckets[6].start
    );
    const currentAvgRating =
      recentRatings.length > 0
        ? recentRatings.reduce((s, r) => s + r.score, 0) / recentRatings.length
        : null;

    // Previous avg rating = first 2 weeks (buckets 0,1) - 6-8 weeks ago
    const previousRatings = groupRatings.filter(
      (r) => r.ratedAt >= weekBuckets[0].start && r.ratedAt < weekBuckets[2].start
    );
    const previousAvgRating =
      previousRatings.length > 0
        ? previousRatings.reduce((s, r) => s + r.score, 0) / previousRatings.length
        : null;

    // Determine trend
    // Check if we have at least 4 weeks of data
    const weeksWithData = weeklyRatings.filter((w) => w.avgRating !== null).length;
    let trend: "improving" | "declining" | "stable" | "new";
    if (weeksWithData < 4) {
      trend = "new";
    } else if (currentAvgRating !== null && previousAvgRating !== null) {
      if (currentAvgRating > previousAvgRating + 0.3) {
        trend = "improving";
      } else if (currentAvgRating < previousAvgRating - 0.3) {
        trend = "declining";
      } else {
        trend = "stable";
      }
    } else {
      trend = "new";
    }

    // Could be email percentage
    const ratedWithCouldBeEmail = groupRatings.filter(
      (r) => r.couldBeEmail !== null
    );
    const couldBeEmailCount = ratedWithCouldBeEmail.filter(
      (r) => r.couldBeEmail === true
    ).length;
    const couldBeEmailPct =
      ratedWithCouldBeEmail.length > 0
        ? Math.round((couldBeEmailCount / ratedWithCouldBeEmail.length) * 100)
        : 0;

    // Meeting type from most recent occurrence
    const mostRecent = groupMeetings[0]; // already sorted desc
    const meetingType = mostRecent.meetingType || "unclassified";

    // Display title from the most recent occurrence
    const title = mostRecent.title || "Untitled";

    result.push({
      title,
      meetingType,
      occurrencesPerMonth: Math.round(occurrencesPerMonth * 10) / 10,
      monthlyCost: Math.round(monthlyCost * 100) / 100,
      yearlyCost: Math.round(yearlyCost * 100) / 100,
      currentAvgRating:
        currentAvgRating !== null
          ? Math.round(currentAvgRating * 10) / 10
          : null,
      previousAvgRating:
        previousAvgRating !== null
          ? Math.round(previousAvgRating * 10) / 10
          : null,
      trend,
      couldBeEmailPct,
      weeklyRatings,
    });
  }

  // Sort by monthlyCost descending
  result.sort((a, b) => b.monthlyCost - a.monthlyCost);

  return NextResponse.json({ meetings: result });
}
