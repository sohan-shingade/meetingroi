import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings, weeklyReports } from "@/lib/db/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { generateMeetingsCsv, generateReportsCsv } from "@/lib/export";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  if (!type || !["meetings", "reports"].includes(type)) {
    return NextResponse.json(
      { error: "Invalid type parameter. Use 'meetings' or 'reports'." },
      { status: 400 }
    );
  }

  let csv: string;

  if (type === "meetings") {
    const conditions = [eq(meetings.userId, session.user.id)];
    if (from) conditions.push(gte(meetings.startTime, new Date(from)));
    if (to) conditions.push(lte(meetings.startTime, new Date(to)));

    const userMeetings = await db
      .select()
      .from(meetings)
      .where(and(...conditions))
      .orderBy(desc(meetings.startTime));

    const userRatings = await db
      .select()
      .from(ratings)
      .where(eq(ratings.userId, session.user.id));

    const ratingsMap = new Map(userRatings.map((r) => [r.meetingId, r]));

    const meetingsWithRatings = userMeetings.map((m) => ({
      ...m,
      rating: ratingsMap.get(m.id) || null,
    }));

    csv = generateMeetingsCsv(meetingsWithRatings);
  } else {
    const conditions = [eq(weeklyReports.userId, session.user.id)];
    if (from) conditions.push(gte(weeklyReports.weekStart, from));
    if (to) conditions.push(lte(weeklyReports.weekStart, to));

    const reports = await db
      .select()
      .from(weeklyReports)
      .where(and(...conditions))
      .orderBy(desc(weeklyReports.weekStart));

    csv = generateReportsCsv(reports);
  }

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": 'attachment; filename="meetingroi-export.csv"',
    },
  });
}
