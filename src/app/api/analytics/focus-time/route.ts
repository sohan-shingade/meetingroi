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
} from "date-fns";

const WORKING_HOURS = 9; // 9am-6pm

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
        lte(meetings.startTime, endOfDay(newest))
      )
    );

  // Group meetings by date
  const meetingsByDate = new Map<string, number>();
  for (const m of userMeetings) {
    const dateKey = format(startOfDay(m.startTime), "yyyy-MM-dd");
    meetingsByDate.set(
      dateKey,
      (meetingsByDate.get(dateKey) || 0) + m.durationMinutes
    );
  }

  // Build daily data
  const daily = weekdays.map((day) => {
    const dateKey = format(day, "yyyy-MM-dd");
    const meetingMinutes = meetingsByDate.get(dateKey) || 0;
    const meetingHours = Math.round((meetingMinutes / 60) * 10) / 10;
    const focusHours =
      Math.round(Math.max(0, WORKING_HOURS - meetingHours) * 10) / 10;
    return {
      date: dateKey,
      meetingHours,
      focusHours,
    };
  });

  // Calculate weekly averages
  const totalMeetingHours = daily.reduce((s, d) => s + d.meetingHours, 0);
  const totalFocusHours = daily.reduce((s, d) => s + d.focusHours, 0);
  const totalHours = totalMeetingHours + totalFocusHours;
  const ratio =
    totalHours > 0
      ? Math.round((totalFocusHours / totalHours) * 100) / 100
      : 1;

  const weeklyAvg = {
    meetingHours: Math.round((totalMeetingHours / 20) * 10) / 10,
    focusHours: Math.round((totalFocusHours / 20) * 10) / 10,
    ratio,
  };

  // Today's focus hours
  const todayEntry = daily.find((d) => {
    const dayDate = new Date(d.date + "T12:00:00");
    return isToday(dayDate);
  });
  const todayFocus = todayEntry ? todayEntry.focusHours : WORKING_HOURS;

  return NextResponse.json({
    weeklyAvg,
    daily,
    todayFocus,
  });
}
