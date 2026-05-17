import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings } from "@/lib/db/schema";
import { eq, and, gte } from "drizzle-orm";
import { subWeeks } from "date-fns";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const fourWeeksAgo = subWeeks(new Date(), 4);

  const userMeetings = await db
    .select({
      startTime: meetings.startTime,
      estimatedCost: meetings.estimatedCost,
    })
    .from(meetings)
    .where(
      and(
        eq(meetings.userId, session.user.id),
        gte(meetings.startTime, fourWeeksAgo)
      )
    );

  // Build 7x24 matrix: matrix[dayOfWeek][hour] = { count, totalCost }
  const matrix: { count: number; totalCost: number }[][] = Array.from(
    { length: 7 },
    () => Array.from({ length: 24 }, () => ({ count: 0, totalCost: 0 }))
  );

  for (const meeting of userMeetings) {
    const date = new Date(meeting.startTime);
    const dayOfWeek = date.getDay(); // 0=Sun...6=Sat
    const hour = date.getHours();
    matrix[dayOfWeek][hour].count += 1;
    matrix[dayOfWeek][hour].totalCost += parseFloat(
      meeting.estimatedCost || "0"
    );
  }

  return NextResponse.json({ matrix });
}
