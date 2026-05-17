import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings, users, departments } from "@/lib/db/schema";
import { eq, and, gte, sql } from "drizzle-orm";
import { subWeeks } from "date-fns";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get current user to find their team
  const currentUser = await db
    .select({ teamId: users.teamId })
    .from(users)
    .where(eq(users.id, session.user.id))
    .then((rows) => rows[0]);

  const fourWeeksAgo = subWeeks(new Date(), 4);

  if (!currentUser?.teamId) {
    // No team — return personal stats as a single entry
    const personalMeetings = await db
      .select({
        totalCost: sql<string>`coalesce(sum(${meetings.estimatedCost}), '0')`,
        totalMinutes: sql<number>`coalesce(sum(${meetings.durationMinutes}), 0)`,
        meetingCount: sql<number>`count(*)`,
      })
      .from(meetings)
      .where(
        and(
          eq(meetings.userId, session.user.id),
          gte(meetings.startTime, fourWeeksAgo)
        )
      )
      .then((rows) => rows[0]);

    const personalRatings = await db
      .select({
        avgRating: sql<string>`coalesce(avg(${ratings.score}), '0')`,
      })
      .from(ratings)
      .where(eq(ratings.userId, session.user.id))
      .then((rows) => rows[0]);

    return NextResponse.json({
      benchmarks: [
        {
          name: "Personal",
          totalCost: parseFloat(personalMeetings?.totalCost || "0"),
          totalHours: (personalMeetings?.totalMinutes || 0) / 60,
          meetingCount: Number(personalMeetings?.meetingCount || 0),
          avgRating: parseFloat(personalRatings?.avgRating || "0"),
        },
      ],
    });
  }

  // Get all team members with their departments
  const teamMembers = await db
    .select({
      userId: users.id,
      departmentId: users.departmentId,
    })
    .from(users)
    .where(eq(users.teamId, currentUser.teamId));

  const teamMemberIds = teamMembers.map((m) => m.userId);

  if (teamMemberIds.length === 0) {
    return NextResponse.json({ benchmarks: [] });
  }

  // Get all departments for this team
  const teamDepartments = await db
    .select({
      id: departments.id,
      name: departments.name,
    })
    .from(departments)
    .where(eq(departments.teamId, currentUser.teamId));

  const deptMap = new Map(teamDepartments.map((d) => [d.id, d.name]));

  // Build a map of userId -> departmentName
  const userDeptMap = new Map<string, string>();
  for (const member of teamMembers) {
    const deptName = member.departmentId
      ? deptMap.get(member.departmentId) || "Unassigned"
      : "Unassigned";
    userDeptMap.set(member.userId, deptName);
  }

  // Query meetings for all team members in the past 4 weeks
  const teamMeetings = await db
    .select({
      userId: meetings.userId,
      estimatedCost: meetings.estimatedCost,
      durationMinutes: meetings.durationMinutes,
      meetingId: meetings.id,
    })
    .from(meetings)
    .where(
      and(
        sql`${meetings.userId} = ANY(${teamMemberIds})`,
        gte(meetings.startTime, fourWeeksAgo)
      )
    );

  // Query ratings for all team members
  const teamRatings = await db
    .select({
      userId: ratings.userId,
      score: ratings.score,
    })
    .from(ratings)
    .where(sql`${ratings.userId} = ANY(${teamMemberIds})`);

  // Build a userId -> ratings map
  const userRatingsMap = new Map<string, number[]>();
  for (const r of teamRatings) {
    const existing = userRatingsMap.get(r.userId) || [];
    existing.push(r.score);
    userRatingsMap.set(r.userId, existing);
  }

  // Aggregate by department
  const deptStats = new Map<
    string,
    {
      totalCost: number;
      totalMinutes: number;
      meetingCount: number;
      ratingScores: number[];
    }
  >();

  for (const meeting of teamMeetings) {
    const deptName = userDeptMap.get(meeting.userId) || "Unassigned";
    const existing = deptStats.get(deptName) || {
      totalCost: 0,
      totalMinutes: 0,
      meetingCount: 0,
      ratingScores: [],
    };
    existing.totalCost += parseFloat(meeting.estimatedCost || "0");
    existing.totalMinutes += meeting.durationMinutes;
    existing.meetingCount += 1;
    deptStats.set(deptName, existing);
  }

  // Merge ratings into department stats
  for (const member of teamMembers) {
    const deptName = userDeptMap.get(member.userId) || "Unassigned";
    const existing = deptStats.get(deptName) || {
      totalCost: 0,
      totalMinutes: 0,
      meetingCount: 0,
      ratingScores: [],
    };
    const memberRatings = userRatingsMap.get(member.userId) || [];
    existing.ratingScores.push(...memberRatings);
    deptStats.set(deptName, existing);
  }

  const benchmarks = Array.from(deptStats.entries()).map(([name, stats]) => ({
    name,
    totalCost: Math.round(stats.totalCost * 100) / 100,
    totalHours: Math.round((stats.totalMinutes / 60) * 100) / 100,
    meetingCount: stats.meetingCount,
    avgRating:
      stats.ratingScores.length > 0
        ? Math.round(
            (stats.ratingScores.reduce((a, b) => a + b, 0) /
              stats.ratingScores.length) *
              100
          ) / 100
        : 0,
  }));

  // Sort by totalCost descending
  benchmarks.sort((a, b) => b.totalCost - a.totalCost);

  return NextResponse.json({ benchmarks });
}
