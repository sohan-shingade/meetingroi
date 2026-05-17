import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings } from "@/lib/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";
import {
  subDays,
  isWeekend,
  startOfDay,
  endOfDay,
  format,
} from "date-fns";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Collect the past 30 weekdays
  const weekdays: Date[] = [];
  let cursor = new Date();
  // Start from today and go backwards
  while (weekdays.length < 30) {
    if (!isWeekend(cursor)) {
      weekdays.push(startOfDay(cursor));
    }
    cursor = subDays(cursor, 1);
  }

  // weekdays[0] is most recent (today if weekday), weekdays[29] is oldest
  const oldest = weekdays[weekdays.length - 1];
  const newest = weekdays[0];

  // Get all user meetings in this date range
  const userMeetings = await db
    .select({ startTime: meetings.startTime })
    .from(meetings)
    .where(
      and(
        eq(meetings.userId, session.user.id),
        gte(meetings.startTime, startOfDay(oldest)),
        lte(meetings.startTime, endOfDay(newest))
      )
    );

  // Build a set of dates that have meetings
  const meetingDates = new Set<string>();
  for (const m of userMeetings) {
    meetingDates.add(format(startOfDay(m.startTime), "yyyy-MM-dd"));
  }

  // Build daily data (most recent first)
  const dailyData = weekdays.map((day) => ({
    date: format(day, "yyyy-MM-dd"),
    free: !meetingDates.has(format(day, "yyyy-MM-dd")),
  }));

  // Calculate current streak (consecutive free days from most recent)
  let currentStreak = 0;
  for (const day of dailyData) {
    if (day.free) {
      currentStreak++;
    } else {
      break;
    }
  }

  // Calculate longest streak
  let longestStreak = 0;
  let tempStreak = 0;
  // Process from oldest to newest for longest streak
  const reversed = [...dailyData].reverse();
  for (const day of reversed) {
    if (day.free) {
      tempStreak++;
      longestStreak = Math.max(longestStreak, tempStreak);
    } else {
      tempStreak = 0;
    }
  }

  const totalFreeDays = dailyData.filter((d) => d.free).length;

  return NextResponse.json({
    currentStreak,
    longestStreak,
    totalFreeDays,
    totalDays: 30,
    dailyData,
  });
}
