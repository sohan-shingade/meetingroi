import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings } from "@/lib/db/schema";
import { eq, and, gte, sql } from "drizzle-orm";
import { subDays } from "date-fns";

interface RecurringMeetingSummary {
  title: string;
  occurrences: number;
  totalCost: number;
  monthlyCost: number;
  yearlyCost: number;
  avgRating: number | null;
  couldBeEmailPct: number;
  flagged: boolean;
  flagReason: string | null;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const thirtyDaysAgo = subDays(new Date(), 30);

  // Get all recurring meetings for the past 30 days
  const recurringMeetings = await db
    .select({
      id: meetings.id,
      title: meetings.title,
      googleEventId: meetings.googleEventId,
      estimatedCost: meetings.estimatedCost,
      startTime: meetings.startTime,
    })
    .from(meetings)
    .where(
      and(
        eq(meetings.userId, session.user.id),
        eq(meetings.isRecurring, true),
        gte(meetings.startTime, thirtyDaysAgo)
      )
    );

  if (recurringMeetings.length === 0) {
    return NextResponse.json({ audits: [] });
  }

  // Get all ratings for these meetings
  const meetingIds = recurringMeetings.map((m) => m.id);
  const meetingRatings = await db
    .select({
      meetingId: ratings.meetingId,
      score: ratings.score,
      couldBeEmail: ratings.couldBeEmail,
    })
    .from(ratings)
    .where(
      and(
        eq(ratings.userId, session.user.id),
        sql`${ratings.meetingId} = ANY(${meetingIds})`
      )
    );

  // Build ratings lookup
  const ratingsMap = new Map<
    string,
    { scores: number[]; couldBeEmailCount: number; totalRatings: number }
  >();
  for (const r of meetingRatings) {
    const existing = ratingsMap.get(r.meetingId) || {
      scores: [],
      couldBeEmailCount: 0,
      totalRatings: 0,
    };
    existing.scores.push(r.score);
    if (r.couldBeEmail) existing.couldBeEmailCount += 1;
    existing.totalRatings += 1;
    ratingsMap.set(r.meetingId, existing);
  }

  // Group meetings by title (fallback to base googleEventId)
  const groups = new Map<
    string,
    { meetingIds: string[]; totalCost: number; count: number }
  >();

  for (const meeting of recurringMeetings) {
    // Use title as grouping key, fallback to base event ID (strip trailing _date suffixes)
    const groupKey =
      meeting.title ||
      meeting.googleEventId.replace(/_\d{8}(T\d{6}Z?)?$/, "");
    const existing = groups.get(groupKey) || {
      meetingIds: [],
      totalCost: 0,
      count: 0,
    };
    existing.meetingIds.push(meeting.id);
    existing.totalCost += parseFloat(meeting.estimatedCost || "0");
    existing.count += 1;
    groups.set(groupKey, existing);
  }

  // Build summaries
  const audits: RecurringMeetingSummary[] = [];

  for (const [title, group] of groups) {
    // Aggregate ratings for all meetings in this group
    let allScores: number[] = [];
    let totalCouldBeEmail = 0;
    let totalRatings = 0;

    for (const mid of group.meetingIds) {
      const r = ratingsMap.get(mid);
      if (r) {
        allScores.push(...r.scores);
        totalCouldBeEmail += r.couldBeEmailCount;
        totalRatings += r.totalRatings;
      }
    }

    const avgRating =
      allScores.length > 0
        ? Math.round(
            (allScores.reduce((a, b) => a + b, 0) / allScores.length) * 100
          ) / 100
        : null;

    const couldBeEmailPct =
      totalRatings > 0
        ? Math.round((totalCouldBeEmail / totalRatings) * 10000) / 100
        : 0;

    // Flag logic
    const lowRating = avgRating !== null && avgRating < 3;
    const highEmailPct = couldBeEmailPct > 50;
    const flagged = lowRating || highEmailPct;

    let flagReason: string | null = null;
    if (lowRating && highEmailPct) {
      flagReason = "Low rating & high email %";
    } else if (lowRating) {
      flagReason = "Low average rating";
    } else if (highEmailPct) {
      flagReason = "High could-be-email %";
    }

    const monthlyCost = group.totalCost;
    const yearlyCost = monthlyCost * 12;

    audits.push({
      title,
      occurrences: group.count,
      totalCost: Math.round(group.totalCost * 100) / 100,
      monthlyCost: Math.round(monthlyCost * 100) / 100,
      yearlyCost: Math.round(yearlyCost * 100) / 100,
      avgRating,
      couldBeEmailPct,
      flagged,
      flagReason,
    });
  }

  // Sort by cost descending
  audits.sort((a, b) => b.totalCost - a.totalCost);

  return NextResponse.json({ audits });
}
