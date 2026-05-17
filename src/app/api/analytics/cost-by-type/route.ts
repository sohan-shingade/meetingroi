import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings } from "@/lib/db/schema";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { startOfMonth, endOfMonth, parseISO } from "date-fns";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const fromParam = searchParams.get("from");
  const toParam = searchParams.get("to");

  const now = new Date();
  const start = fromParam ? parseISO(fromParam) : startOfMonth(now);
  const end = toParam ? parseISO(toParam) : endOfMonth(now);

  // Fetch all non-dismissed meetings in the period with optional rating join
  const rows = await db
    .select({
      meetingType: meetings.meetingType,
      durationMinutes: meetings.durationMinutes,
      estimatedCost: meetings.estimatedCost,
      ratingScore: ratings.score,
      couldBeEmail: ratings.couldBeEmail,
    })
    .from(meetings)
    .leftJoin(
      ratings,
      and(eq(ratings.meetingId, meetings.id), eq(ratings.userId, session.user.id))
    )
    .where(
      and(
        eq(meetings.userId, session.user.id),
        gte(meetings.startTime, start),
        lte(meetings.startTime, end),
        eq(meetings.dismissed, false)
      )
    );

  // Group by meetingType
  const grouped = new Map<
    string,
    {
      meetingCount: number;
      totalMinutes: number;
      totalCost: number;
      ratingSum: number;
      ratingCount: number;
      couldBeEmailCount: number;
    }
  >();

  for (const row of rows) {
    const type = row.meetingType || "unclassified";
    let entry = grouped.get(type);
    if (!entry) {
      entry = {
        meetingCount: 0,
        totalMinutes: 0,
        totalCost: 0,
        ratingSum: 0,
        ratingCount: 0,
        couldBeEmailCount: 0,
      };
      grouped.set(type, entry);
    }

    entry.meetingCount += 1;
    entry.totalMinutes += row.durationMinutes;
    entry.totalCost += parseFloat(row.estimatedCost || "0");

    if (row.ratingScore != null) {
      entry.ratingSum += row.ratingScore;
      entry.ratingCount += 1;
    }

    if (row.couldBeEmail) {
      entry.couldBeEmailCount += 1;
    }
  }

  const breakdown = Array.from(grouped.entries())
    .map(([type, data]) => ({
      type,
      meetingCount: data.meetingCount,
      totalHours: Math.round((data.totalMinutes / 60) * 10) / 10,
      totalCost: Math.round(data.totalCost * 100) / 100,
      avgRating:
        data.ratingCount > 0
          ? Math.round((data.ratingSum / data.ratingCount) * 10) / 10
          : null,
      couldBeEmailPct:
        data.meetingCount > 0
          ? Math.round((data.couldBeEmailCount / data.meetingCount) * 100)
          : 0,
    }))
    .sort((a, b) => b.totalCost - a.totalCost);

  const totalCost = breakdown.reduce((sum, b) => sum + b.totalCost, 0);

  return NextResponse.json({
    period: {
      start: start.toISOString(),
      end: end.toISOString(),
    },
    breakdown,
    totalCost: Math.round(totalCost * 100) / 100,
  });
}
