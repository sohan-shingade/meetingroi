import { authenticateApiKey } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { weeklyReports } from "@/lib/db/schema";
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

  const conditions = [eq(weeklyReports.userId, user.id)];

  if (from) {
    conditions.push(gte(weeklyReports.weekStart, from));
  }

  if (to) {
    conditions.push(lte(weeklyReports.weekStart, to));
  }

  const results = await db
    .select()
    .from(weeklyReports)
    .where(and(...conditions));

  return NextResponse.json(results);
}
