import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { teams, users, meetings } from "@/lib/db/schema";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { startOfMonth, endOfMonth } from "date-fns";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check if user is a team owner
  const ownedTeams = await db
    .select()
    .from(teams)
    .where(eq(teams.ownerId, session.user.id));

  if (ownedTeams.length === 0) {
    return NextResponse.json(
      { error: "Admin access required. You must be a team owner." },
      { status: 403 }
    );
  }

  const team = ownedTeams[0];
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  // Get all team members
  const teamMembers = await db
    .select()
    .from(users)
    .where(eq(users.teamId, team.id));

  const memberIds = teamMembers.map((m) => m.id);

  if (memberIds.length === 0) {
    return NextResponse.json({
      totalSpend: 0,
      avgPerPerson: 0,
      totalHours: 0,
      totalMeetings: 0,
      topExpensiveMeetings: [],
      perPersonBreakdown: [],
    });
  }

  // Get all team members' meetings for the current month
  const teamMeetings = await db
    .select()
    .from(meetings)
    .where(
      and(
        sql`${meetings.userId} IN ${memberIds}`,
        gte(meetings.startTime, monthStart),
        lte(meetings.startTime, monthEnd)
      )
    )
    .orderBy(desc(meetings.startTime));

  // Aggregate totals
  const totalSpend = teamMeetings.reduce(
    (sum, m) => sum + parseFloat(m.estimatedCost || "0"),
    0
  );
  const totalHours = teamMeetings.reduce(
    (sum, m) => sum + m.durationMinutes,
    0
  ) / 60;
  const totalMeetings = teamMeetings.length;
  const avgPerPerson = memberIds.length > 0 ? totalSpend / memberIds.length : 0;

  // Top 10 most expensive meetings
  const topExpensiveMeetings = [...teamMeetings]
    .sort((a, b) => parseFloat(b.estimatedCost || "0") - parseFloat(a.estimatedCost || "0"))
    .slice(0, 10)
    .map((m) => ({
      title: m.title || "Untitled",
      cost: parseFloat(m.estimatedCost || "0"),
      attendeeCount: m.attendeeCount,
    }));

  // Per-person breakdown
  const memberMap = new Map(teamMembers.map((m) => [m.id, m]));
  const perPersonData: Record<
    string,
    { name: string; email: string; meetingCount: number; totalCost: number; totalHours: number }
  > = {};

  for (const member of teamMembers) {
    perPersonData[member.id] = {
      name: member.name || "Unknown",
      email: member.email,
      meetingCount: 0,
      totalCost: 0,
      totalHours: 0,
    };
  }

  for (const meeting of teamMeetings) {
    const person = perPersonData[meeting.userId];
    if (person) {
      person.meetingCount += 1;
      person.totalCost += parseFloat(meeting.estimatedCost || "0");
      person.totalHours += meeting.durationMinutes / 60;
    }
  }

  const perPersonBreakdown = Object.values(perPersonData).sort(
    (a, b) => b.totalCost - a.totalCost
  );

  return NextResponse.json({
    totalSpend,
    avgPerPerson,
    totalHours,
    totalMeetings,
    topExpensiveMeetings,
    perPersonBreakdown,
  });
}
