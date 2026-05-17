import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { actionItems } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod/v4";

const createSchema = z.object({
  meetingId: z.string().uuid(),
  text: z.string().min(1),
  assigneeEmail: z.string().email().optional(),
  dueDate: z.string().optional(),
});

const updateSchema = z.object({
  id: z.string().uuid(),
  completed: z.boolean().optional(),
  text: z.string().min(1).optional(),
});

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const meetingId = request.nextUrl.searchParams.get("meetingId");
  if (!meetingId) {
    return NextResponse.json(
      { error: "meetingId is required" },
      { status: 400 }
    );
  }

  const items = await db
    .select()
    .from(actionItems)
    .where(
      and(
        eq(actionItems.meetingId, meetingId),
        eq(actionItems.userId, session.user.id)
      )
    );

  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const [item] = await db
    .insert(actionItems)
    .values({
      meetingId: parsed.data.meetingId,
      userId: session.user.id,
      text: parsed.data.text,
      assigneeEmail: parsed.data.assigneeEmail || null,
      dueDate: parsed.data.dueDate || null,
    })
    .returning();

  return NextResponse.json(item);
}

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.completed !== undefined) updates.completed = parsed.data.completed;
  if (parsed.data.text !== undefined) updates.text = parsed.data.text;

  const [item] = await db
    .update(actionItems)
    .set(updates)
    .where(
      and(
        eq(actionItems.id, parsed.data.id),
        eq(actionItems.userId, session.user.id)
      )
    )
    .returning();

  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(item);
}

export async function DELETE(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const [item] = await db
    .delete(actionItems)
    .where(
      and(
        eq(actionItems.id, id),
        eq(actionItems.userId, session.user.id)
      )
    )
    .returning();

  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
