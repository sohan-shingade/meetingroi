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
  isToday,
  addMinutes,
  differenceInMinutes,
} from "date-fns";

const SHORT_GAP_THRESHOLD = 45; // minutes

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Collect the past 20 weekdays
  const weekdays: Date[] = [];
  let cursor = new Date();
  while (weekdays.length < 20) {
    if (!isWeekend(cursor)) {
      weekdays.push(startOfDay(cursor));
    }
    cursor = subDays(cursor, 1);
  }

  const oldest = weekdays[weekdays.length - 1];
  const newest = weekdays[0];

  const userMeetings = await db
    .select({
      startTime: meetings.startTime,
      durationMinutes: meetings.durationMinutes,
    })
    .from(meetings)
    .where(
      and(
        eq(meetings.userId, session.user.id),
        gte(meetings.startTime, startOfDay(oldest)),
        lte(meetings.startTime, endOfDay(newest)),
        eq(meetings.dismissed, false)
      )
    );

  // Group meetings by date and sort by startTime
  const meetingsByDate = new Map<
    string,
    { startTime: Date; durationMinutes: number }[]
  >();

  for (const m of userMeetings) {
    const dateKey = format(startOfDay(m.startTime), "yyyy-MM-dd");
    if (!meetingsByDate.has(dateKey)) {
      meetingsByDate.set(dateKey, []);
    }
    meetingsByDate.get(dateKey)!.push(m);
  }

  // Sort each day's meetings by start time
  for (const [, dayMeetings] of meetingsByDate) {
    dayMeetings.sort(
      (a, b) => a.startTime.getTime() - b.startTime.getTime()
    );
  }

  // Calculate fragmentation for each day
  const daily = weekdays.map((day) => {
    const dateKey = format(day, "yyyy-MM-dd");
    const dayMeetings = meetingsByDate.get(dateKey) || [];

    if (dayMeetings.length < 2) {
      return {
        date: dateKey,
        fragmentationPct: 0,
        shortGaps: 0,
        totalGaps: 0,
      };
    }

    let shortGaps = 0;
    let totalGaps = 0;

    for (let i = 0; i < dayMeetings.length - 1; i++) {
      const currentEnd = addMinutes(
        dayMeetings[i].startTime,
        dayMeetings[i].durationMinutes
      );
      const nextStart = dayMeetings[i + 1].startTime;

      const gapMinutes = differenceInMinutes(nextStart, currentEnd);

      // Only count positive gaps (skip overlapping meetings)
      if (gapMinutes > 0) {
        totalGaps += 1;
        if (gapMinutes < SHORT_GAP_THRESHOLD) {
          shortGaps += 1;
        }
      }
    }

    const fragmentationPct =
      totalGaps > 0 ? Math.round((shortGaps / totalGaps) * 100) : 0;

    return {
      date: dateKey,
      fragmentationPct,
      shortGaps,
      totalGaps,
    };
  });

  // Weekly average
  const daysWithGaps = daily.filter((d) => d.totalGaps > 0);
  const weeklyAvg =
    daysWithGaps.length > 0
      ? Math.round(
          daysWithGaps.reduce((s, d) => s + d.fragmentationPct, 0) /
            daysWithGaps.length
        )
      : 0;

  // Today's fragmentation
  const todayEntry = daily.find((d) => {
    const dayDate = new Date(d.date + "T12:00:00");
    return isToday(dayDate);
  });
  const todayFragmentation = todayEntry?.fragmentationPct ?? 0;
  const todayShortGaps = todayEntry?.shortGaps ?? 0;

  return NextResponse.json({
    weeklyAvg,
    daily,
    todayFragmentation,
    todayShortGaps,
  });
}
