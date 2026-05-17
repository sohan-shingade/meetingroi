import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users, teams, meetingPolicies } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";

const policySchema = z.object({
  maxDurationMinutes: z.number().int().min(15).max(480).nullable().optional(),
  maxAttendees: z.number().int().min(1).max(200).nullable().optional(),
  requireAgenda: z.boolean().optional(),
  recurringReviewDays: z.number().int().min(7).max(365).nullable().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.user.id));

  if (!user?.teamId) {
    return NextResponse.json({ policy: null });
  }

  const [policy] = await db
    .select()
    .from(meetingPolicies)
    .where(eq(meetingPolicies.teamId, user.teamId));

  return NextResponse.json({ policy: policy || null });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.user.id));

  if (!user?.teamId) {
    return NextResponse.json({ error: "No team" }, { status: 400 });
  }

  // Check if user is team owner
  const [team] = await db
    .select()
    .from(teams)
    .where(eq(teams.id, user.teamId));

  if (!team || team.ownerId !== session.user.id) {
    return NextResponse.json(
      { error: "Only team owners can modify policies" },
      { status: 403 }
    );
  }

  const body = await request.json();
  const parsed = policySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.maxDurationMinutes !== undefined) {
    updateData.maxDurationMinutes = parsed.data.maxDurationMinutes;
  }
  if (parsed.data.maxAttendees !== undefined) {
    updateData.maxAttendees = parsed.data.maxAttendees;
  }
  if (parsed.data.requireAgenda !== undefined) {
    updateData.requireAgenda = parsed.data.requireAgenda;
  }
  if (parsed.data.recurringReviewDays !== undefined) {
    updateData.recurringReviewDays = parsed.data.recurringReviewDays;
  }

  // Upsert: check if policy exists for team
  const [existing] = await db
    .select()
    .from(meetingPolicies)
    .where(eq(meetingPolicies.teamId, user.teamId));

  if (existing) {
    await db
      .update(meetingPolicies)
      .set(updateData)
      .where(eq(meetingPolicies.id, existing.id));
  } else {
    await db.insert(meetingPolicies).values({
      teamId: user.teamId,
      ...updateData,
    });
  }

  return NextResponse.json({ success: true });
}
