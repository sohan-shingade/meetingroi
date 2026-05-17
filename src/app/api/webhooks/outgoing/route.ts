import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { webhooks } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod/v4";
import crypto from "crypto";

const createSchema = z.object({
  url: z.string().url(),
  events: z.array(z.string().min(1)).min(1),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userWebhooks = await db
    .select()
    .from(webhooks)
    .where(eq(webhooks.userId, session.user.id));

  return NextResponse.json(userWebhooks);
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

  const secret = crypto.randomUUID();

  const [hook] = await db
    .insert(webhooks)
    .values({
      userId: session.user.id,
      url: parsed.data.url,
      events: parsed.data.events,
      secret,
    })
    .returning();

  return NextResponse.json({ ...hook, secret });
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

  const [hook] = await db
    .delete(webhooks)
    .where(
      and(eq(webhooks.id, id), eq(webhooks.userId, session.user.id))
    )
    .returning();

  if (!hook) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
