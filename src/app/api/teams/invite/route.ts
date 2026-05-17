import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users, teams } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";

const inviteSchema = z.object({
  email: z.email(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  if (!user || !user.teamId) {
    return NextResponse.json({ error: "You are not in a team" }, { status: 400 });
  }

  const [team] = await db.select().from(teams).where(eq(teams.id, user.teamId));
  if (!team || team.ownerId !== session.user.id) {
    return NextResponse.json({ error: "Only the team owner can invite members" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email", details: parsed.error.issues }, { status: 400 });
  }

  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, parsed.data.email));

  if (existingUser) {
    if (existingUser.teamId) {
      return NextResponse.json({ error: "User already belongs to a team" }, { status: 400 });
    }
    await db
      .update(users)
      .set({ teamId: team.id })
      .where(eq(users.id, existingUser.id));

    return NextResponse.json({ success: true, joined: true, userId: existingUser.id });
  }

  const inviteLink = `/dashboard/settings?joinTeam=${team.id}`;
  return NextResponse.json({ success: true, joined: false, inviteLink });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  if (!user || !user.teamId) {
    return NextResponse.json({ error: "You are not in a team" }, { status: 400 });
  }

  const [team] = await db.select().from(teams).where(eq(teams.id, user.teamId));
  if (!team || team.ownerId !== session.user.id) {
    return NextResponse.json({ error: "Only the team owner can remove members" }, { status: 403 });
  }

  if (userId === session.user.id) {
    return NextResponse.json({ error: "Cannot remove yourself" }, { status: 400 });
  }

  const [targetUser] = await db.select().from(users).where(eq(users.id, userId));
  if (!targetUser || targetUser.teamId !== team.id) {
    return NextResponse.json({ error: "User is not in your team" }, { status: 400 });
  }

  await db
    .update(users)
    .set({ teamId: null })
    .where(eq(users.id, userId));

  return NextResponse.json({ success: true });
}
