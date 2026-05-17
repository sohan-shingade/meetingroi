import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { teams, users, meetings, ratings } from "@/lib/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";
import { startOfMonth, endOfMonth } from "date-fns";
import {
  MEETING_TYPE_LABELS,
  type MeetingType,
} from "@/lib/meeting-classifier";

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
      { error: "Not a team owner" },
      { status: 403 }
    );
  }

  const team = ownedTeams[0];
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  // Get all team members
  const members = await db
    .select()
    .from(users)
    .where(eq(users.teamId, team.id));

  if (members.length === 0) {
    return NextResponse.json({
      teamTotalCost: 0,
      teamTotalHours: 0,
      teamTotalMeetings: 0,
      avgCostPerPerson: 0,
      costPerUsefulHour: null,
      perPerson: [],
      byType: [],
      topOrganizers: [],
    });
  }

  // Fetch meetings and ratings for all team members in current month
  const memberIds = members.map((m) => m.id);

  const allMeetings: {
    id: string;
    userId: string;
    title: string | null;
    durationMinutes: number;
    estimatedCost: string | null;
    meetingType: string | null;
    organizerEmail: string | null;
    startTime: Date;
  }[] = [];

  const allRatings: {
    meetingId: string;
    userId: string;
    score: number;
  }[] = [];

  // Fetch in batches per member to avoid complex queries
  for (const memberId of memberIds) {
    const memberMeetings = await db
      .select({
        id: meetings.id,
        userId: meetings.userId,
        title: meetings.title,
        durationMinutes: meetings.durationMinutes,
        estimatedCost: meetings.estimatedCost,
        meetingType: meetings.meetingType,
        organizerEmail: meetings.organizerEmail,
        startTime: meetings.startTime,
      })
      .from(meetings)
      .where(
        and(
          eq(meetings.userId, memberId),
          gte(meetings.startTime, monthStart),
          lte(meetings.startTime, monthEnd),
          eq(meetings.dismissed, false)
        )
      );

    allMeetings.push(...memberMeetings);

    const memberRatings = await db
      .select({
        meetingId: ratings.meetingId,
        userId: ratings.userId,
        score: ratings.score,
      })
      .from(ratings)
      .where(eq(ratings.userId, memberId));

    allRatings.push(...memberRatings);
  }

  // Build ratings map: meetingId -> score
  const ratingsMap = new Map<string, number>();
  for (const r of allRatings) {
    ratingsMap.set(r.meetingId, r.score);
  }

  // Aggregate totals
  let teamTotalCost = 0;
  let teamTotalMinutes = 0;
  const teamTotalMeetings = allMeetings.length;

  for (const m of allMeetings) {
    teamTotalCost += parseFloat(m.estimatedCost || "0");
    teamTotalMinutes += m.durationMinutes;
  }

  const teamTotalHours = Math.round((teamTotalMinutes / 60) * 10) / 10;
  const memberCount = members.length;
  const avgCostPerPerson = memberCount > 0 ? Math.round(teamTotalCost / memberCount) : 0;

  // Cost per useful hour: hours of meetings rated >= 4
  let usefulMinutes = 0;
  let hasAnyRating = false;
  for (const m of allMeetings) {
    const score = ratingsMap.get(m.id);
    if (score != null) {
      hasAnyRating = true;
      if (score >= 4) {
        usefulMinutes += m.durationMinutes;
      }
    }
  }
  const usefulHours = usefulMinutes / 60;
  const costPerUsefulHour =
    hasAnyRating && usefulHours > 0
      ? Math.round((teamTotalCost / usefulHours) * 100) / 100
      : null;

  // Per-person breakdown
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const perPersonData = new Map<
    string,
    {
      meetingCount: number;
      totalMinutes: number;
      totalCost: number;
      ratingSum: number;
      ratingCount: number;
    }
  >();

  for (const memberId of memberIds) {
    perPersonData.set(memberId, {
      meetingCount: 0,
      totalMinutes: 0,
      totalCost: 0,
      ratingSum: 0,
      ratingCount: 0,
    });
  }

  for (const m of allMeetings) {
    const entry = perPersonData.get(m.userId);
    if (!entry) continue;
    entry.meetingCount += 1;
    entry.totalMinutes += m.durationMinutes;
    entry.totalCost += parseFloat(m.estimatedCost || "0");

    const score = ratingsMap.get(m.id);
    if (score != null) {
      entry.ratingSum += score;
      entry.ratingCount += 1;
    }
  }

  const perPerson = memberIds.map((id) => {
    const member = memberMap.get(id)!;
    const data = perPersonData.get(id)!;
    return {
      name: member.name || member.email,
      email: member.email,
      meetingCount: data.meetingCount,
      totalHours: Math.round((data.totalMinutes / 60) * 10) / 10,
      totalCost: Math.round(data.totalCost * 100) / 100,
      avgRating:
        data.ratingCount > 0
          ? Math.round((data.ratingSum / data.ratingCount) * 10) / 10
          : null,
    };
  });

  // By type breakdown
  const typeMap = new Map<
    string,
    { count: number; cost: number }
  >();

  for (const m of allMeetings) {
    const type = m.meetingType || "unclassified";
    let entry = typeMap.get(type);
    if (!entry) {
      entry = { count: 0, cost: 0 };
      typeMap.set(type, entry);
    }
    entry.count += 1;
    entry.cost += parseFloat(m.estimatedCost || "0");
  }

  const byType = Array.from(typeMap.entries())
    .map(([type, data]) => ({
      type,
      label: MEETING_TYPE_LABELS[type as MeetingType] ?? type,
      count: data.count,
      cost: Math.round(data.cost * 100) / 100,
    }))
    .sort((a, b) => b.cost - a.cost);

  // Top organizers: for each team member, count meetings they organized
  const memberEmailMap = new Map(members.map((m) => [m.email, m]));
  const organizerData = new Map<
    string,
    {
      meetingsCreated: number;
      ratingSum: number;
      ratingCount: number;
      bestMeetingTitle: string | null;
      bestMeetingRating: number;
    }
  >();

  for (const member of members) {
    organizerData.set(member.email, {
      meetingsCreated: 0,
      ratingSum: 0,
      ratingCount: 0,
      bestMeetingTitle: null,
      bestMeetingRating: 0,
    });
  }

  for (const m of allMeetings) {
    if (!m.organizerEmail) continue;
    const entry = organizerData.get(m.organizerEmail);
    if (!entry) continue;

    entry.meetingsCreated += 1;
    const score = ratingsMap.get(m.id);
    if (score != null) {
      entry.ratingSum += score;
      entry.ratingCount += 1;
      if (score > entry.bestMeetingRating) {
        entry.bestMeetingRating = score;
        entry.bestMeetingTitle = m.title;
      }
    }
  }

  const topOrganizers = Array.from(organizerData.entries())
    .filter(([, data]) => data.meetingsCreated > 0)
    .map(([email, data]) => {
      const member = memberEmailMap.get(email);
      return {
        name: member?.name || email,
        email,
        meetingsCreated: data.meetingsCreated,
        avgRating:
          data.ratingCount > 0
            ? Math.round((data.ratingSum / data.ratingCount) * 10) / 10
            : null,
        bestMeeting: data.bestMeetingTitle,
      };
    })
    .sort((a, b) => {
      if (a.avgRating == null && b.avgRating == null) return 0;
      if (a.avgRating == null) return 1;
      if (b.avgRating == null) return -1;
      return b.avgRating - a.avgRating;
    });

  return NextResponse.json({
    teamTotalCost: Math.round(teamTotalCost * 100) / 100,
    teamTotalHours,
    teamTotalMeetings,
    avgCostPerPerson,
    costPerUsefulHour,
    perPerson,
    byType,
    topOrganizers,
  });
}
