import { authenticateApiKey } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { meetings } from "@/lib/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const user = await authenticateApiKey(request);
  if (!user) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const conditions = [eq(meetings.userId, user.id)];

  if (from) {
    const fromDate = new Date(from);
    if (!isNaN(fromDate.getTime())) {
      conditions.push(gte(meetings.startTime, fromDate));
    }
  }

  if (to) {
    const toDate = new Date(to);
    if (!isNaN(toDate.getTime())) {
      conditions.push(lte(meetings.startTime, toDate));
    }
  }

  const results = await db
    .select()
    .from(meetings)
    .where(and(...conditions))
    .limit(500);

  return NextResponse.json(results);
}
