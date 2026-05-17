export interface Recommendation {
  id: string;
  priority: "high" | "medium" | "low";
  action:
    | "cancel"
    | "reduce_frequency"
    | "shorten"
    | "convert_async"
    | "add_agenda"
    | "set_end_date"
    | "review";
  title: string;
  description: string;
  meetingTitle: string;
  monthlySavings: number;
  annualSavings: number;
}

interface MeetingInput {
  id: string;
  title: string | null;
  isRecurring: boolean;
  estimatedCost: string | null;
  durationMinutes: number;
  startTime: Date;
  attendeeCount: number;
}

interface RatingInput {
  meetingId: string;
  score: number;
  couldBeEmail: boolean;
  hadAgenda: boolean | null;
}

interface RecurringGroup {
  title: string;
  meetings: MeetingInput[];
  ratings: RatingInput[];
  totalCost: number;
  monthlyCost: number;
  avgRating: number | null;
  ratedCount: number;
  couldBeEmailPct: number;
  hadAgendaPct: number | null;
  oldestMeetingDate: Date;
  newestRatingDate: Date | null;
}

export function generateRecommendations(
  meetings: MeetingInput[],
  ratings: RatingInput[]
): Recommendation[] {
  const recommendations: Recommendation[] = [];

  // Build a ratings lookup by meetingId
  const ratingsMap = new Map<string, RatingInput[]>();
  for (const r of ratings) {
    const existing = ratingsMap.get(r.meetingId) || [];
    existing.push(r);
    ratingsMap.set(r.meetingId, existing);
  }

  // Group recurring meetings by title
  const recurringGroups = new Map<string, RecurringGroup>();

  for (const meeting of meetings) {
    if (!meeting.isRecurring) continue;
    const groupKey = meeting.title || "Untitled";
    let group = recurringGroups.get(groupKey);
    if (!group) {
      group = {
        title: groupKey,
        meetings: [],
        ratings: [],
        totalCost: 0,
        monthlyCost: 0,
        avgRating: null,
        ratedCount: 0,
        couldBeEmailPct: 0,
        hadAgendaPct: null,
        oldestMeetingDate: meeting.startTime,
        newestRatingDate: null,
      };
      recurringGroups.set(groupKey, group);
    }
    group.meetings.push(meeting);
    group.totalCost += parseFloat(meeting.estimatedCost || "0");

    // Track oldest meeting date
    if (meeting.startTime < group.oldestMeetingDate) {
      group.oldestMeetingDate = meeting.startTime;
    }

    // Collect ratings for this meeting
    const meetingRatings = ratingsMap.get(meeting.id) || [];
    group.ratings.push(...meetingRatings);
  }

  // Calculate aggregated stats for each group
  for (const group of recurringGroups.values()) {
    // Monthly cost: total cost in the period observed (assuming ~60 day window)
    // Normalize to monthly
    if (group.meetings.length > 0) {
      const earliest = group.meetings.reduce(
        (min, m) => (m.startTime < min ? m.startTime : min),
        group.meetings[0].startTime
      );
      const latest = group.meetings.reduce(
        (max, m) => (m.startTime > max ? m.startTime : max),
        group.meetings[0].startTime
      );
      const daySpan =
        Math.max(
          1,
          (latest.getTime() - earliest.getTime()) / (1000 * 60 * 60 * 24)
        );
      group.monthlyCost = (group.totalCost / daySpan) * 30;
    }

    if (group.ratings.length > 0) {
      const totalScore = group.ratings.reduce((sum, r) => sum + r.score, 0);
      group.avgRating =
        Math.round((totalScore / group.ratings.length) * 100) / 100;
      group.ratedCount = group.ratings.length;

      const couldBeEmailCount = group.ratings.filter(
        (r) => r.couldBeEmail
      ).length;
      group.couldBeEmailPct =
        (couldBeEmailCount / group.ratings.length) * 100;

      const agendaRatings = group.ratings.filter(
        (r) => r.hadAgenda !== null
      );
      if (agendaRatings.length > 0) {
        const hadAgendaCount = agendaRatings.filter(
          (r) => r.hadAgenda === true
        ).length;
        group.hadAgendaPct = (hadAgendaCount / agendaRatings.length) * 100;
      }
    }
  }

  // Generate recommendations for each recurring group
  for (const group of recurringGroups.values()) {
    // CANCEL: avg rating < 2.0 for 3+ rated occurrences
    if (
      group.avgRating !== null &&
      group.avgRating < 2.0 &&
      group.ratedCount >= 3
    ) {
      recommendations.push({
        id: crypto.randomUUID(),
        priority: "high",
        action: "cancel",
        title: `Cancel "${group.title}"`,
        description: `Average rating of ${group.avgRating.toFixed(1)}/5 across ${group.ratedCount} ratings. This meeting consistently underdelivers value.`,
        meetingTitle: group.title,
        monthlySavings: Math.round(group.monthlyCost * 100) / 100,
        annualSavings: Math.round(group.monthlyCost * 12 * 100) / 100,
      });
      continue; // Don't double-recommend
    }

    // CONVERT_ASYNC: >50% couldBeEmail
    if (group.ratings.length > 0 && group.couldBeEmailPct > 50) {
      recommendations.push({
        id: crypto.randomUUID(),
        priority: "high",
        action: "convert_async",
        title: `Replace "${group.title}" with async update`,
        description: `${Math.round(group.couldBeEmailPct)}% of attendees say this could be an email. Switch to a written update and reclaim the time.`,
        meetingTitle: group.title,
        monthlySavings: Math.round(group.monthlyCost * 100) / 100,
        annualSavings: Math.round(group.monthlyCost * 12 * 100) / 100,
      });
      continue;
    }

    // REDUCE_FREQUENCY: weekly recurring with avg rating 2.0-3.0
    if (
      group.avgRating !== null &&
      group.avgRating >= 2.0 &&
      group.avgRating <= 3.0 &&
      group.meetings.length >= 3 // at least ~3 occurrences suggests weekly
    ) {
      const halfMonthlyCost = group.monthlyCost / 2;
      recommendations.push({
        id: crypto.randomUUID(),
        priority: "medium",
        action: "reduce_frequency",
        title: `Move "${group.title}" to biweekly`,
        description: `Average rating ${group.avgRating.toFixed(1)}/5 suggests moderate value. Reducing frequency saves cost while maintaining alignment.`,
        meetingTitle: group.title,
        monthlySavings: Math.round(halfMonthlyCost * 100) / 100,
        annualSavings: Math.round(halfMonthlyCost * 12 * 100) / 100,
      });
      continue;
    }

    // ADD_AGENDA: meetings where hadAgenda is consistently false/null and rating < 3
    if (
      group.hadAgendaPct !== null &&
      group.hadAgendaPct < 20 &&
      group.avgRating !== null &&
      group.avgRating < 3
    ) {
      recommendations.push({
        id: crypto.randomUUID(),
        priority: "medium",
        action: "add_agenda",
        title: `Add agenda to "${group.title}"`,
        description: `This meeting rarely has an agenda and has a ${group.avgRating.toFixed(1)}/5 rating. Adding a structured agenda improves scores by ~40%.`,
        meetingTitle: group.title,
        monthlySavings: 0,
        annualSavings: 0,
      });
      continue;
    }

    // SET_END_DATE: recurring 60+ days with no recent rating
    const now = new Date();
    const daysSinceOldest =
      (now.getTime() - group.oldestMeetingDate.getTime()) /
      (1000 * 60 * 60 * 24);
    if (daysSinceOldest >= 60 && group.ratings.length === 0) {
      recommendations.push({
        id: crypto.randomUUID(),
        priority: "low",
        action: "set_end_date",
        title: `Review and set end date for "${group.title}"`,
        description: `This recurring meeting has been running for ${Math.round(daysSinceOldest)} days with no ratings. Consider adding an expiration date.`,
        meetingTitle: group.title,
        monthlySavings: 0,
        annualSavings: 0,
      });
    }
  }

  // REVIEW: low-rated non-recurring expensive meetings
  const nonRecurringMeetings = meetings.filter((m) => !m.isRecurring);
  for (const meeting of nonRecurringMeetings) {
    const meetingRatings = ratingsMap.get(meeting.id) || [];
    if (meetingRatings.length === 0) continue;

    const avgScore =
      meetingRatings.reduce((sum, r) => sum + r.score, 0) /
      meetingRatings.length;
    const cost = parseFloat(meeting.estimatedCost || "0");

    if (avgScore < 2.5 && cost > 100) {
      recommendations.push({
        id: crypto.randomUUID(),
        priority: "low",
        action: "review",
        title: `Review whether "${meeting.title || "Untitled"}" is needed`,
        description: `This ${formatCurrency(cost)} meeting scored ${avgScore.toFixed(1)}/5. Consider if the outcome could be achieved differently.`,
        meetingTitle: meeting.title || "Untitled",
        monthlySavings: Math.round(cost * 100) / 100,
        annualSavings: 0,
      });
    }
  }

  // Sort by monthlySavings descending
  recommendations.sort((a, b) => b.monthlySavings - a.monthlySavings);

  // Return top 10
  return recommendations.slice(0, 10);
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
