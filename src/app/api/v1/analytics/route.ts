import { authenticateApiKey } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { meetings, ratings } from "@/lib/db/schema";
import { eq, and, gte } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const user = await authenticateApiKey(request);
  if (!user) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [meetingStats] = await db
    .select({
      totalMeetings: sql<number>`count(*)::int`,
      totalCost: sql<string>`coalesce(sum(${meetings.estimatedCost}), 0)`,
      totalHours: sql<string>`coalesce(sum(${meetings.durationMinutes}), 0)::numeric / 60`,
    })
    .from(meetings)
    .where(
      and(
        eq(meetings.userId, user.id),
        gte(meetings.startTime, thirtyDaysAgo)
      )
    );

  const [ratingStats] = await db
    .select({
      avgRating: sql<string>`coalesce(avg(${ratings.score}), 0)`,
    })
    .from(ratings)
    .where(
      and(
        eq(ratings.userId, user.id),
        gte(ratings.ratedAt, thirtyDaysAgo)
      )
    );

  return NextResponse.json({
    totalMeetings: meetingStats?.totalMeetings ?? 0,
    totalCost: parseFloat(meetingStats?.totalCost ?? "0"),
    totalHours: parseFloat(meetingStats?.totalHours ?? "0"),
    avgRating: parseFloat(ratingStats?.avgRating ?? "0"),
  });
}
