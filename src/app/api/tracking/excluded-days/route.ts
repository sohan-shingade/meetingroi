import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { excludedDays } from "@/lib/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";
import { z } from "zod/v4";

const postSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be ISO date (YYYY-MM-DD)"),
  reason: z.string().max(200).optional(),
});

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const conditions = [eq(excludedDays.userId, session.user.id)];
  if (from) conditions.push(gte(excludedDays.date, from));
  if (to) conditions.push(lte(excludedDays.date, to));

  const rows = await db
    .select({
      id: excludedDays.id,
      date: excludedDays.date,
      reason: excludedDays.reason,
    })
    .from(excludedDays)
    .where(and(...conditions));

  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { date, reason } = parsed.data;

  // Upsert: insert or update reason on conflict
  await db
    .insert(excludedDays)
    .values({
      userId: session.user.id,
      date,
      reason: reason ?? null,
    })
    .onConflictDoUpdate({
      target: [excludedDays.userId, excludedDays.date],
      set: { reason: reason ?? null },
    });

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Invalid date parameter" }, { status: 400 });
  }

  await db
    .delete(excludedDays)
    .where(
      and(
        eq(excludedDays.userId, session.user.id),
        eq(excludedDays.date, date)
      )
    );

  return NextResponse.json({ success: true });
}
