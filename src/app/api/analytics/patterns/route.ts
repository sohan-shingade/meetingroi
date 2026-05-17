import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings, users } from "@/lib/db/schema";
import { eq, and, gte } from "drizzle-orm";
import { subDays } from "date-fns";
import { detectPatterns } from "@/lib/pattern-detector";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const sixtyDaysAgo = subDays(now, 60);

  // Fetch user's hourly rate
  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.id, session.user.id));
  const currentUser = userRows[0];
  const hourlyRate = parseFloat(currentUser?.hourlyRate || "75");

  // Fetch meetings from the past 60 days
  const userMeetings = await db
    .select()
    .from(meetings)
    .where(
      and(
        eq(meetings.userId, session.user.id),
        gte(meetings.startTime, sixtyDaysAgo)
      )
    )
    .limit(1000);

  // Fetch all ratings for these meetings
  const userRatings = await db
    .select()
    .from(ratings)
    .where(eq(ratings.userId, session.user.id));

  // Filter ratings to only those belonging to fetched meetings
  const meetingIds = new Set(userMeetings.map((m) => m.id));
  const relevantRatings = userRatings.filter((r) => meetingIds.has(r.meetingId));

  const detected = detectPatterns(userMeetings, relevantRatings, hourlyRate);

  return NextResponse.json(detected);
}
