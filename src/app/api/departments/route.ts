import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users, departments } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod/v4";

const createDepartmentSchema = z.object({
  name: z.string().min(1).max(100),
  hourlyRate: z.number().min(0).max(10000),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  if (!user?.teamId) {
    return NextResponse.json({ error: "No team found" }, { status: 400 });
  }

  const depts = await db
    .select()
    .from(departments)
    .where(eq(departments.teamId, user.teamId));

  return NextResponse.json(depts);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  if (!user?.teamId) {
    return NextResponse.json({ error: "No team found" }, { status: 400 });
  }

  const body = await request.json();
  const parsed = createDepartmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const [dept] = await db
    .insert(departments)
    .values({
      teamId: user.teamId,
      name: parsed.data.name,
      hourlyRate: parsed.data.hourlyRate.toString(),
    })
    .returning();

  return NextResponse.json(dept);
}

export async function DELETE(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  if (!user?.teamId) {
    return NextResponse.json({ error: "No team found" }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing department id" }, { status: 400 });
  }

  await db
    .delete(departments)
    .where(and(eq(departments.id, id), eq(departments.teamId, user.teamId)));

  return NextResponse.json({ success: true });
}
