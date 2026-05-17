import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { generateMeetingSummary } from "@/lib/ai-summary";
import { z } from "zod/v4";

const bodySchema = z.object({
  notes: z.string().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [meeting] = await db
    .select()
    .from(meetings)
    .where(
      and(eq(meetings.id, id), eq(meetings.userId, session.user.id))
    );

  if (!meeting) {
    return NextResponse.json({ error: "Meeting not found" }, { status: 404 });
  }

  let notes: string | undefined;
  try {
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (parsed.success) {
      notes = parsed.data.notes;
    }
  } catch {
    // No body provided, that's fine
  }

  const summary = await generateMeetingSummary(
    meeting.title || "Untitled Meeting",
    meeting.attendeeCount,
    meeting.durationMinutes,
    notes
  );

  return NextResponse.json(summary);
}
