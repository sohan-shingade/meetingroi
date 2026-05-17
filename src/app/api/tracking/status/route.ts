import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users, excludedDays } from "@/lib/db/schema";
import { eq, count } from "drizzle-orm";
import { z } from "zod/v4";

const validDays = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

const updateSchema = z.object({
  paused: z.boolean().optional(),
  trackingDays: z
    .array(z.enum(validDays))
    .min(1, "Must track at least one day")
    .optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] = await db
    .select({
      trackingPaused: users.trackingPaused,
      trackingDays: users.trackingDays,
    })
    .from(users)
    .where(eq(users.id, session.user.id));

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const [{ value: excludedCount }] = await db
    .select({ value: count() })
    .from(excludedDays)
    .where(eq(excludedDays.userId, session.user.id));

  return NextResponse.json({
    paused: user.trackingPaused ?? false,
    trackingDays: user.trackingDays,
    excludedDaysCount: excludedCount,
  });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.paused !== undefined) {
    updateData.trackingPaused = parsed.data.paused;
  }
  if (parsed.data.trackingDays !== undefined) {
    updateData.trackingDays = parsed.data.trackingDays;
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  await db
    .update(users)
    .set(updateData)
    .where(eq(users.id, session.user.id));

  return NextResponse.json({ success: true });
}
