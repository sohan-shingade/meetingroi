import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings } from "@/lib/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";
import {
  subWeeks,
  startOfDay,
  endOfDay,
  isWeekend,
  format,
  differenceInMinutes,
  getHours,
  subDays,
} from "date-fns";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const fourWeeksAgo = startOfDay(subWeeks(now, 4));

  const userMeetings = await db
    .select({
      id: meetings.id,
      startTime: meetings.startTime,
      endTime: meetings.endTime,
      durationMinutes: meetings.durationMinutes,
    })
    .from(meetings)
    .where(
      and(
        eq(meetings.userId, session.user.id),
        gte(meetings.startTime, fourWeeksAgo),
        lte(meetings.startTime, endOfDay(now))
      )
    );

  // Collect weekdays in the past 4 weeks
  const weekdays: Date[] = [];
  let cursor = startOfDay(now);
  const boundary = startOfDay(fourWeeksAgo);
  while (cursor >= boundary) {
    if (!isWeekend(cursor)) {
      weekdays.push(cursor);
    }
    cursor = subDays(cursor, 1);
  }
  const totalWeekdays = weekdays.length || 1;

  // Group meetings by date key
  const meetingsByDate = new Map<
    string,
    { startTime: Date; endTime: Date; durationMinutes: number }[]
  >();
  for (const m of userMeetings) {
    const dateKey = format(startOfDay(m.startTime), "yyyy-MM-dd");
    if (!meetingsByDate.has(dateKey)) meetingsByDate.set(dateKey, []);
    meetingsByDate.get(dateKey)!.push({
      startTime: m.startTime,
      endTime: m.endTime,
      durationMinutes: m.durationMinutes,
    });
  }

  // Calculate metrics
  const totalMeetings = userMeetings.length;
  const avgMeetingsPerDay = totalMeetings / totalWeekdays;

  // Heavy days: days with >6 hours of meetings
  let heavyDayCount = 0;
  for (const [, dayMeetings] of meetingsByDate) {
    const totalMinutes = dayMeetings.reduce(
      (sum, m) => sum + m.durationMinutes,
      0
    );
    if (totalMinutes > 360) heavyDayCount++;
  }
  const heavyDays = (heavyDayCount / totalWeekdays) * 100;

  // After-hours meetings: before 8am or after 6pm
  let afterHoursMeetings = 0;
  for (const m of userMeetings) {
    const hour = getHours(m.startTime);
    if (hour < 8 || hour >= 18) {
      afterHoursMeetings++;
    }
  }

  // Back-to-back chains: days where 3+ meetings have <15 min gaps
  let backToBackChains = 0;
  let totalGapMinutes = 0;
  let totalGapCount = 0;

  for (const [, dayMeetings] of meetingsByDate) {
    // Sort by start time
    const sorted = [...dayMeetings].sort(
      (a, b) => a.startTime.getTime() - b.startTime.getTime()
    );

    let chainLength = 1;
    for (let i = 1; i < sorted.length; i++) {
      const gap = differenceInMinutes(
        sorted[i].startTime,
        sorted[i - 1].endTime
      );
      totalGapMinutes += Math.max(0, gap);
      totalGapCount++;

      if (gap < 15) {
        chainLength++;
      } else {
        chainLength = 1;
      }
    }

    if (chainLength >= 3) {
      backToBackChains++;
    }
  }

  const avgGapMinutes = totalGapCount > 0 ? totalGapMinutes / totalGapCount : 0;

  // Calculate risk level
  let riskLevel: "healthy" | "watch" | "burnout-risk";
  if (
    avgMeetingsPerDay > 6 ||
    heavyDays > 30 ||
    afterHoursMeetings > 8
  ) {
    riskLevel = "burnout-risk";
  } else if (
    avgMeetingsPerDay < 4 &&
    heavyDays < 10 &&
    afterHoursMeetings < 3
  ) {
    riskLevel = "healthy";
  } else {
    riskLevel = "watch";
  }

  return NextResponse.json({
    avgMeetingsPerDay: Math.round(avgMeetingsPerDay * 10) / 10,
    heavyDays: Math.round(heavyDays * 10) / 10,
    afterHoursMeetings,
    backToBackChains,
    avgGapMinutes: Math.round(avgGapMinutes),
    riskLevel,
  });
}
