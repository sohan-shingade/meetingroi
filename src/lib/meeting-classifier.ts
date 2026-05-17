export type MeetingType =
  | "standup"
  | "one_on_one"
  | "all_hands"
  | "planning"
  | "retro"
  | "status"
  | "external"
  | "interview"
  | "training"
  | "social"
  | "adhoc"
  | "unclassified";

export const MEETING_TYPE_LABELS: Record<MeetingType, string> = {
  standup: "Standup",
  one_on_one: "1:1",
  all_hands: "All-Hands",
  planning: "Planning",
  retro: "Retrospective",
  status: "Status Update",
  external: "External",
  interview: "Interview",
  training: "Training",
  social: "Social",
  adhoc: "Ad Hoc",
  unclassified: "Meeting",
};

export const MEETING_TYPE_ICONS: Record<MeetingType, string> = {
  standup: ">>",
  one_on_one: "::",
  all_hands: "##",
  planning: "[]",
  retro: "<>",
  status: "--",
  external: "@@",
  interview: "??",
  training: "!!",
  social: "~~",
  adhoc: "**",
  unclassified: "..",
};

// Matchers are ordered by priority — first match wins.
// 1. standup: keyword + short duration + recurring (most specific)
// 2. one_on_one: exactly 2 attendees + recurring
// 3. interview: keyword match (hiring-related)
// 4. retro: keyword match (retrospective-related)
// 5. planning: keyword match (sprint/backlog-related)
// 6. all_hands: keyword match OR large attendee count (>=15)
// 7. training: keyword match (workshop/onboarding)
// 8. social: keyword match (team events)
// 9. external: cross-domain attendees
// 10. status: keyword match + recurring (broad catch-all for recurring syncs)
// 11. adhoc: any non-recurring meeting (broadest fallback)
const matchers: { type: MeetingType; test: (m: ClassifyInput) => boolean }[] = [
  {
    type: "standup",
    test: (m) =>
      /standup|daily scrum|daily sync|daily huddle/i.test(m.title || "") &&
      m.durationMinutes <= 20 &&
      !!m.isRecurring,
  },
  {
    type: "one_on_one",
    test: (m) => m.attendeeCount === 2 && !!m.isRecurring,
  },
  {
    type: "interview",
    test: (m) =>
      /interview|candidate|phone screen|hiring|recruiting/i.test(
        m.title || ""
      ),
  },
  {
    type: "retro",
    test: (m) =>
      /retro|retrospective|postmortem|post-mortem|lessons learned/i.test(
        m.title || ""
      ),
  },
  {
    type: "planning",
    test: (m) =>
      /planning|sprint plan|backlog|grooming|refinement|estimation/i.test(
        m.title || ""
      ),
  },
  {
    type: "all_hands",
    test: (m) =>
      /all.hands|all-hands|town.hall|company meeting|org meeting/i.test(
        m.title || ""
      ) || m.attendeeCount >= 15,
  },
  {
    type: "training",
    test: (m) =>
      /workshop|training|onboarding|bootcamp|lunch.and.learn|brown.bag|course/i.test(
        m.title || ""
      ),
  },
  {
    type: "social",
    test: (m) =>
      /happy.hour|team.lunch|team.event|offsite|celebration|social|team.building/i.test(
        m.title || ""
      ),
  },
  {
    type: "external",
    test: (m) => {
      if (!m.organizerEmail || !m.attendeeEmails?.length) return false;
      const orgDomain = m.organizerEmail.split("@")[1];
      return m.attendeeEmails.some((e) => {
        const d = e.split("@")[1];
        return d && d !== orgDomain;
      });
    },
  },
  {
    type: "status",
    test: (m) =>
      /status|sync|check.in|weekly|catch.up|update|stand-up/i.test(
        m.title || ""
      ) && !!m.isRecurring,
  },
  {
    type: "adhoc",
    test: (m) => !m.isRecurring,
  },
];

interface ClassifyInput {
  title: string | null;
  attendeeCount: number;
  attendeeEmails: string[] | null;
  durationMinutes: number;
  isRecurring: boolean | null;
  organizerEmail: string | null;
}

export function classifyMeeting(meeting: ClassifyInput): MeetingType {
  for (const matcher of matchers) {
    if (matcher.test(meeting)) return matcher.type;
  }
  return "unclassified";
}
