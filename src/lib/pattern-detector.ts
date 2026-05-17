import { subDays, subWeeks, startOfWeek, differenceInDays, isWeekend } from "date-fns";

export interface DetectedPattern {
  type: string;
  severity: "high" | "medium" | "low";
  title: string;
  description: string;
  meetingTitle?: string;
  estimatedMonthlySavings?: number;
  recommendation: string;
}

interface MeetingRow {
  id: string;
  title: string | null;
  startTime: Date;
  endTime: Date;
  durationMinutes: number;
  attendeeCount: number;
  isRecurring: boolean | null;
  estimatedCost: string | null;
  createdAt: Date;
}

interface RatingRow {
  meetingId: string;
  score: number;
  couldBeEmail: boolean | null;
  hadAgenda: boolean | null;
  ratedAt: Date;
}

export function detectPatterns(
  meetingsData: MeetingRow[],
  ratingsData: RatingRow[],
  userHourlyRate: number
): DetectedPattern[] {
  const patterns: DetectedPattern[] = [];
  const now = new Date();

  const ratingsMap = new Map<string, RatingRow[]>();
  for (const r of ratingsData) {
    const arr = ratingsMap.get(r.meetingId) || [];
    arr.push(r);
    ratingsMap.set(r.meetingId, arr);
  }

  // 1. recurring_degradation
  detectRecurringDegradation(meetingsData, ratingsMap, now, patterns);

  // 2. expensive_low_rated
  detectExpensiveLowRated(meetingsData, ratingsMap, patterns);

  // 3. could_be_email
  detectCouldBeEmail(meetingsData, ratingsMap, patterns);

  // 4. meeting_inflation
  detectMeetingInflation(meetingsData, now, patterns);

  // 5. stale_recurring
  detectStaleRecurring(meetingsData, ratingsMap, now, patterns);

  // 6. focus_erosion
  detectFocusErosion(meetingsData, now, patterns);

  // 7. no_agenda_penalty
  detectNoAgendaPenalty(ratingsData, patterns);

  // Sort by estimatedMonthlySavings descending (nulls last)
  patterns.sort((a, b) => {
    const aVal = a.estimatedMonthlySavings ?? -1;
    const bVal = b.estimatedMonthlySavings ?? -1;
    return bVal - aVal;
  });

  return patterns;
}

function detectRecurringDegradation(
  meetingsData: MeetingRow[],
  ratingsMap: Map<string, RatingRow[]>,
  now: Date,
  patterns: DetectedPattern[]
) {
  const recurring = meetingsData.filter((m) => m.isRecurring);
  const groups = new Map<string, MeetingRow[]>();

  for (const m of recurring) {
    const key = (m.title || "Untitled").trim().toLowerCase();
    const arr = groups.get(key) || [];
    arr.push(m);
    groups.set(key, arr);
  }

  const twoWeeksAgo = subWeeks(now, 2);
  const fourWeeksAgo = subWeeks(now, 4);
  const sixWeeksAgo = subWeeks(now, 6);

  for (const [, groupMeetings] of groups) {
    const recentScores: number[] = [];
    const olderScores: number[] = [];

    for (const m of groupMeetings) {
      const mRatings = ratingsMap.get(m.id);
      if (!mRatings) continue;
      for (const r of mRatings) {
        if (r.ratedAt >= twoWeeksAgo) {
          recentScores.push(r.score);
        } else if (r.ratedAt >= sixWeeksAgo && r.ratedAt < fourWeeksAgo) {
          olderScores.push(r.score);
        }
      }
    }

    if (recentScores.length === 0 || olderScores.length === 0) continue;

    const recentAvg =
      recentScores.reduce((s, v) => s + v, 0) / recentScores.length;
    const olderAvg =
      olderScores.reduce((s, v) => s + v, 0) / olderScores.length;
    const drop = olderAvg - recentAvg;

    if (drop > 0.5) {
      const title = groupMeetings[0].title || "Untitled";
      const monthlyCost =
        groupMeetings.reduce(
          (s, m) => s + parseFloat(m.estimatedCost || "0"),
          0
        ) / 2;

      patterns.push({
        type: "recurring_degradation",
        severity: drop > 1.0 ? "high" : "medium",
        title: `"${title}" quality is dropping`,
        description: `Rating dropped from ${olderAvg.toFixed(1)} to ${recentAvg.toFixed(1)} over the past 6 weeks. This meeting costs ~$${Math.round(monthlyCost)}/month.`,
        meetingTitle: title,
        estimatedMonthlySavings: Math.round(monthlyCost),
        recommendation:
          "Review the meeting format or consider restructuring. Invite fewer people or shorten the duration.",
      });
    }
  }
}

function detectExpensiveLowRated(
  meetingsData: MeetingRow[],
  ratingsMap: Map<string, RatingRow[]>,
  patterns: DetectedPattern[]
) {
  const expensive = meetingsData.filter(
    (m) => parseFloat(m.estimatedCost || "0") > 150
  );

  let totalMonthlySavings = 0;
  const lowRatedExpensive: MeetingRow[] = [];

  for (const m of expensive) {
    const mRatings = ratingsMap.get(m.id);
    if (!mRatings || mRatings.length === 0) continue;
    const avgScore =
      mRatings.reduce((s, r) => s + r.score, 0) / mRatings.length;
    if (avgScore < 2.5) {
      lowRatedExpensive.push(m);
      totalMonthlySavings += parseFloat(m.estimatedCost || "0") / 2;
    }
  }

  if (lowRatedExpensive.length > 0) {
    patterns.push({
      type: "expensive_low_rated",
      severity: "high",
      title: `${lowRatedExpensive.length} expensive meetings rated poorly`,
      description: `Found ${lowRatedExpensive.length} meetings costing >$150 each with average ratings below 2.5. These represent ~$${Math.round(totalMonthlySavings)}/month in low-value spending.`,
      estimatedMonthlySavings: Math.round(totalMonthlySavings),
      recommendation:
        "Cancel or restructure these meetings. Consider async alternatives or reducing attendee count.",
    });
  }
}

function detectCouldBeEmail(
  meetingsData: MeetingRow[],
  ratingsMap: Map<string, RatingRow[]>,
  patterns: DetectedPattern[]
) {
  const recurring = meetingsData.filter((m) => m.isRecurring);
  const groups = new Map<string, MeetingRow[]>();

  for (const m of recurring) {
    const key = (m.title || "Untitled").trim().toLowerCase();
    const arr = groups.get(key) || [];
    arr.push(m);
    groups.set(key, arr);
  }

  for (const [, groupMeetings] of groups) {
    let totalRated = 0;
    let emailCount = 0;

    for (const m of groupMeetings) {
      const mRatings = ratingsMap.get(m.id);
      if (!mRatings) continue;
      for (const r of mRatings) {
        if (r.couldBeEmail !== null) {
          totalRated++;
          if (r.couldBeEmail) emailCount++;
        }
      }
    }

    if (totalRated === 0) continue;
    const pct = emailCount / totalRated;

    if (pct > 0.5) {
      const title = groupMeetings[0].title || "Untitled";
      const monthlyCost =
        groupMeetings.reduce(
          (s, m) => s + parseFloat(m.estimatedCost || "0"),
          0
        ) / 2;

      patterns.push({
        type: "could_be_email",
        severity: monthlyCost > 500 ? "high" : "medium",
        title: `"${title}" could be an email`,
        description: `${Math.round(pct * 100)}% of attendees think this recurring meeting could be replaced with an email. Monthly cost: $${Math.round(monthlyCost)}.`,
        meetingTitle: title,
        estimatedMonthlySavings: Math.round(monthlyCost),
        recommendation:
          "Try replacing with a weekly async update (email, Slack, or doc). Reclaim the time for focused work.",
      });
    }
  }
}

function detectMeetingInflation(
  meetingsData: MeetingRow[],
  now: Date,
  patterns: DetectedPattern[]
) {
  const twoWeeksAgo = subWeeks(now, 2);
  const fourWeeksAgo = subWeeks(now, 4);

  const recentHours = meetingsData
    .filter((m) => m.startTime >= twoWeeksAgo)
    .reduce((s, m) => s + m.durationMinutes, 0) / 60;

  const previousHours = meetingsData
    .filter((m) => m.startTime >= fourWeeksAgo && m.startTime < twoWeeksAgo)
    .reduce((s, m) => s + m.durationMinutes, 0) / 60;

  if (previousHours > 0) {
    const increase = (recentHours - previousHours) / previousHours;
    if (increase > 0.2) {
      patterns.push({
        type: "meeting_inflation",
        severity: "medium",
        title: "Meeting hours are increasing",
        description: `Your meeting time increased by ${Math.round(increase * 100)}% in the past 2 weeks (${recentHours.toFixed(1)}h vs ${previousHours.toFixed(1)}h). This trend adds cost over time.`,
        estimatedMonthlySavings: undefined,
        recommendation:
          "Review recently added meetings. Decline non-essential recurring invites and protect focus blocks.",
      });
    }
  }
}

function detectStaleRecurring(
  meetingsData: MeetingRow[],
  ratingsMap: Map<string, RatingRow[]>,
  now: Date,
  patterns: DetectedPattern[]
) {
  const thirtyDaysAgo = subDays(now, 30);
  const sixtyDaysAgo = subDays(now, 60);
  const recurring = meetingsData.filter((m) => m.isRecurring);
  const groups = new Map<string, MeetingRow[]>();

  for (const m of recurring) {
    const key = (m.title || "Untitled").trim().toLowerCase();
    const arr = groups.get(key) || [];
    arr.push(m);
    groups.set(key, arr);
  }

  for (const [, groupMeetings] of groups) {
    // Check if running for 60+ days
    const earliest = groupMeetings.reduce(
      (min, m) => (m.startTime < min ? m.startTime : min),
      groupMeetings[0].startTime
    );
    if (differenceInDays(now, earliest) < 60) continue;

    // Check if no ratings in the past 30 days
    let hasRecentRating = false;
    for (const m of groupMeetings) {
      const mRatings = ratingsMap.get(m.id);
      if (mRatings) {
        for (const r of mRatings) {
          if (r.ratedAt >= thirtyDaysAgo) {
            hasRecentRating = true;
            break;
          }
        }
      }
      if (hasRecentRating) break;
    }

    if (!hasRecentRating) {
      const title = groupMeetings[0].title || "Untitled";
      const monthlyCost =
        groupMeetings.reduce(
          (s, m) => s + parseFloat(m.estimatedCost || "0"),
          0
        ) / 2;

      patterns.push({
        type: "stale_recurring",
        severity: "low",
        title: `"${title}" has no recent feedback`,
        description: `This recurring meeting has been running for 60+ days with no ratings in the past month. Monthly cost: $${Math.round(monthlyCost)}.`,
        meetingTitle: title,
        estimatedMonthlySavings: Math.round(monthlyCost),
        recommendation:
          "Rate this meeting or consider whether it still provides value. Stale meetings often persist by inertia.",
      });
    }
  }
}

function detectFocusErosion(
  meetingsData: MeetingRow[],
  now: Date,
  patterns: DetectedPattern[]
) {
  const twoWeeksAgo = subWeeks(now, 2);
  const recentMeetings = meetingsData.filter((m) => m.startTime >= twoWeeksAgo);

  // Group by day
  const dayHours = new Map<string, number>();
  for (const m of recentMeetings) {
    const dayKey = m.startTime.toISOString().slice(0, 10);
    dayHours.set(dayKey, (dayHours.get(dayKey) || 0) + m.durationMinutes / 60);
  }

  // Count weekdays in the past 2 weeks
  let weekdays = 0;
  let heavyDays = 0;
  const d = new Date(twoWeeksAgo);
  while (d <= now) {
    if (!isWeekend(d)) {
      weekdays++;
      const dayKey = d.toISOString().slice(0, 10);
      if ((dayHours.get(dayKey) || 0) > 6) {
        heavyDays++;
      }
    }
    d.setDate(d.getDate() + 1);
  }

  if (weekdays > 0 && heavyDays / weekdays > 0.3) {
    patterns.push({
      type: "focus_erosion",
      severity: "medium",
      title: "Too many heavy meeting days",
      description: `${heavyDays} out of ${weekdays} weekdays had over 6 hours of meetings. This leaves minimal time for deep work.`,
      estimatedMonthlySavings: undefined,
      recommendation:
        "Block focus time on your calendar. Set a daily meeting cap and decline non-critical invites on heavy days.",
    });
  }
}

function detectNoAgendaPenalty(
  ratingsData: RatingRow[],
  patterns: DetectedPattern[]
) {
  const withAgenda: number[] = [];
  const withoutAgenda: number[] = [];

  for (const r of ratingsData) {
    if (r.hadAgenda === true) {
      withAgenda.push(r.score);
    } else if (r.hadAgenda === false || r.hadAgenda === null) {
      withoutAgenda.push(r.score);
    }
  }

  if (withAgenda.length === 0 || withoutAgenda.length === 0) return;

  const avgWith =
    withAgenda.reduce((s, v) => s + v, 0) / withAgenda.length;
  const avgWithout =
    withoutAgenda.reduce((s, v) => s + v, 0) / withoutAgenda.length;

  const diff = avgWith - avgWithout;

  if (diff > 1.0) {
    patterns.push({
      type: "no_agenda_penalty",
      severity: "low",
      title: "Meetings without agendas score lower",
      description: `Meetings with agendas average ${avgWith.toFixed(1)} stars vs ${avgWithout.toFixed(1)} without. That's a ${diff.toFixed(1)}-point gap across ${withAgenda.length + withoutAgenda.length} rated meetings.`,
      estimatedMonthlySavings: undefined,
      recommendation: "Add agendas to improve scores.",
    });
  }
}
