import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { classifyMeeting } from "@/lib/meeting-classifier";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userMeetings = await db
    .select()
    .from(meetings)
    .where(eq(meetings.userId, session.user.id));

  let updated = 0;

  for (const meeting of userMeetings) {
    const newType = classifyMeeting({
      title: meeting.title,
      attendeeCount: meeting.attendeeCount,
      attendeeEmails: meeting.attendeeEmails,
      durationMinutes: meeting.durationMinutes,
      isRecurring: meeting.isRecurring,
      organizerEmail: meeting.organizerEmail,
    });

    if (newType !== meeting.meetingType) {
      await db
        .update(meetings)
        .set({ meetingType: newType })
        .where(eq(meetings.id, meeting.id));
      updated++;
    }
  }

  return NextResponse.json({ success: true, updated, total: userMeetings.length });
}
