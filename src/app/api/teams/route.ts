import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users, teams } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";

const createTeamSchema = z.object({
  name: z.string().min(1).max(100),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createTeamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.issues }, { status: 400 });
  }

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (user.teamId) {
    return NextResponse.json({ error: "You already belong to a team" }, { status: 400 });
  }

  const [team] = await db
    .insert(teams)
    .values({
      name: parsed.data.name,
      ownerId: session.user.id,
    })
    .returning();

  await db
    .update(users)
    .set({ teamId: team.id })
    .where(eq(users.id, session.user.id));

  return NextResponse.json({ team });
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  if (!user || !user.teamId) {
    return NextResponse.json({ team: null, members: [] });
  }

  const [team] = await db.select().from(teams).where(eq(teams.id, user.teamId));
  if (!team) {
    return NextResponse.json({ team: null, members: [] });
  }

  const members = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      hourlyRate: users.hourlyRate,
    })
    .from(users)
    .where(eq(users.teamId, user.teamId));

  return NextResponse.json({
    team: { id: team.id, name: team.name, ownerId: team.ownerId },
    members,
  });
}
