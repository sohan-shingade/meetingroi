import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetingOutcomes } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod/v4";

const outcomeSchema = z.object({
  meetingId: z.string().uuid(),
  decisionsCount: z.number().int().min(0).optional(),
  estimatedValueGenerated: z.number().min(0).optional(),
  notes: z.string().optional(),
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

  const [outcome] = await db
    .select()
    .from(meetingOutcomes)
    .where(
      and(
        eq(meetingOutcomes.meetingId, meetingId),
        eq(meetingOutcomes.userId, session.user.id)
      )
    );

  return NextResponse.json(outcome || null);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = outcomeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { meetingId, decisionsCount, estimatedValueGenerated, notes } =
    parsed.data;

  // Upsert outcome
  const existing = await db
    .select()
    .from(meetingOutcomes)
    .where(
      and(
        eq(meetingOutcomes.meetingId, meetingId),
        eq(meetingOutcomes.userId, session.user.id)
      )
    );

  const outcomeData = {
    ...(decisionsCount !== undefined && { decisionsCount }),
    ...(estimatedValueGenerated !== undefined && {
      estimatedValueGenerated: estimatedValueGenerated.toString(),
    }),
    ...(notes !== undefined && { notes }),
  };

  if (existing.length > 0) {
    const [updated] = await db
      .update(meetingOutcomes)
      .set(outcomeData)
      .where(eq(meetingOutcomes.id, existing[0].id))
      .returning();
    return NextResponse.json(updated);
  } else {
    const [created] = await db
      .insert(meetingOutcomes)
      .values({
        meetingId,
        userId: session.user.id,
        decisionsCount: decisionsCount ?? 0,
        estimatedValueGenerated:
          estimatedValueGenerated !== undefined
            ? estimatedValueGenerated.toString()
            : null,
        notes: notes || null,
      })
      .returning();
    return NextResponse.json(created);
  }
}
