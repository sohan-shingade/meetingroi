import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  users,
  meetings,
  ratings,
  actionItems,
  meetingOutcomes,
  excludedDays,
  meetingFreeDays,
  weeklyReports,
} from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";

const settingsSchema = z.object({
  hourlyRate: z.number().min(1).max(10000).optional(),
  isAnonymousRating: z.boolean().optional(),
  syncCalendarIds: z.array(z.string()).optional(),
  syncMinAttendees: z.number().int().min(1).max(50).optional(),
  syncSkipAllDay: z.boolean().optional(),
  syncSkipKeywords: z.array(z.string()).optional(),
  syncStartDate: z.string().optional(),
  onboardingComplete: z.boolean().optional(),
  resetData: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  // Wipe all user data for a fresh start
  if (parsed.data.resetData) {
    // Delete in order: child tables first to respect FK constraints
    // Ratings, action items, outcomes reference meetings
    const userMeetingIds = await db
      .select({ id: meetings.id })
      .from(meetings)
      .where(eq(meetings.userId, session.user.id));
    const meetingIds = userMeetingIds.map((m) => m.id);

    if (meetingIds.length > 0) {
      for (const mid of meetingIds) {
        await db.delete(ratings).where(eq(ratings.meetingId, mid));
        await db.delete(actionItems).where(eq(actionItems.meetingId, mid));
        await db.delete(meetingOutcomes).where(eq(meetingOutcomes.meetingId, mid));
      }
    }
    await db.delete(meetings).where(eq(meetings.userId, session.user.id));
    await db.delete(excludedDays).where(eq(excludedDays.userId, session.user.id));
    await db.delete(meetingFreeDays).where(eq(meetingFreeDays.userId, session.user.id));
    await db.delete(weeklyReports).where(eq(weeklyReports.userId, session.user.id));
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.hourlyRate !== undefined) {
    updateData.hourlyRate = parsed.data.hourlyRate.toString();
  }
  if (parsed.data.isAnonymousRating !== undefined) {
    updateData.isAnonymousRating = parsed.data.isAnonymousRating;
  }
  if (parsed.data.syncCalendarIds !== undefined) {
    updateData.syncCalendarIds = parsed.data.syncCalendarIds;
  }
  if (parsed.data.syncMinAttendees !== undefined) {
    updateData.syncMinAttendees = parsed.data.syncMinAttendees;
  }
  if (parsed.data.syncSkipAllDay !== undefined) {
    updateData.syncSkipAllDay = parsed.data.syncSkipAllDay;
  }
  if (parsed.data.syncSkipKeywords !== undefined) {
    updateData.syncSkipKeywords = parsed.data.syncSkipKeywords;
  }
  if (parsed.data.syncStartDate !== undefined) {
    updateData.syncStartDate = parsed.data.syncStartDate;
  }
  if (parsed.data.onboardingComplete !== undefined) {
    updateData.onboardingComplete = parsed.data.onboardingComplete;
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  await db
    .update(users)
    .set(updateData)
    .where(eq(users.id, session.user.id));

  return NextResponse.json({ success: true });
}
