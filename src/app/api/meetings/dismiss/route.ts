import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod/v4";

const schema = z.object({
  meetingId: z.string().uuid(),
  dismissed: z.boolean(),
});

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { meetingId, dismissed } = parsed.data;

  // Verify user owns this meeting
  const [meeting] = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.id, meetingId), eq(meetings.userId, session.user.id)));

  if (!meeting) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await db
    .update(meetings)
    .set({ dismissed })
    .where(eq(meetings.id, meetingId));

  return NextResponse.json({ success: true, dismissed });
}
