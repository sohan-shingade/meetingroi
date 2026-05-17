# MeetingROI Manager Suite — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Transform MeetingROI from a cost calculator into a full meeting intelligence suite that tells managers exactly which meetings to kill, keep, or restructure — with dollar amounts on every recommendation.

**Architecture:** Three layers built in order: (1) Classification engine tags every meeting with a type, (2) Pattern detection analyzes trends over time across types, (3) Recommendation engine and enhanced reports surface actionable insights. Each layer depends on the previous.

**Tech Stack:** Next.js 16 + Drizzle/Neon + Recharts + Zod. All new UI uses the existing dark theme (monospace, emerald #34d399, bg #050510, borders #1a1a35).

---

## Phase 1: Classification Engine (Tasks 1–3)

### Task 1: Meeting Classification Module

**Files:**
- Create: `src/lib/meeting-classifier.ts`

The classifier auto-detects meeting type from title, attendee count, duration, and recurrence.

```typescript
export type MeetingType =
  | "standup"    // Daily standup / scrum
  | "one_on_one" // Exactly 2 people, recurring
  | "all_hands"  // Large group, company/team-wide
  | "planning"   // Sprint planning, backlog grooming
  | "retro"      // Retrospective, postmortem
  | "status"     // Weekly sync, check-in, status update
  | "external"   // Client/vendor (external email domains)
  | "interview"  // Candidate interviews
  | "training"   // Workshops, onboarding
  | "social"     // Team events, happy hours
  | "adhoc"      // Non-recurring, short notice
  | "unclassified";

export function classifyMeeting(meeting: {
  title: string | null;
  attendeeCount: number;
  attendeeEmails: string[] | null;
  durationMinutes: number;
  isRecurring: boolean | null;
  organizerEmail: string | null;
}): MeetingType
```

Classification rules (checked in priority order):
1. **standup**: title matches /standup|daily scrum|daily sync/i AND duration <= 20 AND recurring
2. **one_on_one**: attendeeCount === 2 AND recurring
3. **interview**: title matches /interview|candidate|phone screen|hiring/i
4. **retro**: title matches /retro|retrospective|postmortem|post-mortem/i
5. **planning**: title matches /planning|sprint plan|backlog|grooming|refinement/i
6. **all_hands**: title matches /all.hands|all-hands|town.hall|company meeting/i OR attendeeCount >= 15
7. **training**: title matches /workshop|training|onboarding|bootcamp|lunch.and.learn|brown.bag/i
8. **social**: title matches /happy.hour|team.lunch|team.event|offsite|celebration|social/i
9. **external**: any attendeeEmail domain !== organizerEmail domain (check after @ sign)
10. **status**: title matches /status|sync|check.in|weekly|catch.up|update/i AND recurring
11. **adhoc**: !isRecurring
12. **unclassified**: everything else

Also export:
```typescript
export const MEETING_TYPE_LABELS: Record<MeetingType, string>
export const MEETING_TYPE_ICONS: Record<MeetingType, string>  // ASCII icons: ">>" for standup, "::" for 1:1, etc.
```

### Task 2: Add meetingType Column + Backfill on Sync

**Files:**
- Modify: `src/lib/db/schema.ts` — add `meetingType text("meeting_type")` to meetings table
- Modify: `src/lib/google-calendar.ts` — call `classifyMeeting()` during sync, store result
- Create: `src/app/api/meetings/reclassify/route.ts` — POST endpoint that re-classifies all existing meetings for the user (useful after changing title patterns)

### Task 3: Show Meeting Type in UI

**Files:**
- Modify: `src/components/meeting-card.tsx` — show type badge (ASCII icon + label) next to title
- Create: `src/components/meeting-type-badge.tsx` — small monospace badge showing type with ASCII icon
- Modify: `src/app/dashboard/meetings/[id]/page.tsx` — show type in detail view

---

## Phase 2: Cost-by-Type Analytics (Tasks 4–5)

### Task 4: Cost-by-Type API

**Files:**
- Create: `src/app/api/analytics/cost-by-type/route.ts`

GET endpoint. For the current user (or team if admin), group meetings by `meetingType` over a configurable period (default: current month). Return:
```typescript
{
  period: { start: string, end: string },
  breakdown: {
    type: MeetingType,
    label: string,
    meetingCount: number,
    totalHours: number,
    totalCost: number,
    avgRating: number | null,
    couldBeEmailPct: number,
    costPct: number,  // % of total cost
  }[],
  totalCost: number,
}
```

### Task 5: Cost-by-Type Chart Component + Dashboard Integration

**Files:**
- Create: `src/components/cost-by-type-chart.tsx` — "use client" component
  - Horizontal bar chart (Recharts BarChart layout="vertical") showing cost per meeting type
  - Each bar labeled with type name + ASCII icon
  - Cost amount at the end of each bar
  - Dark theme styling
  - Below chart: summary table with all columns
- Modify: `src/app/dashboard/page.tsx` — add cost-by-type chart section after the daily costs chart (only show when meetings exist)

---

## Phase 3: Recurring Meeting Scorecard (Tasks 6–7)

### Task 6: Recurring Scorecard API

**Files:**
- Create: `src/app/api/analytics/recurring-scorecard/route.ts`

GET endpoint. For each recurring meeting the user attends:
- Group by recurring meeting identity (title + organizer as key, or same googleEventId prefix)
- For each: calculate weekly avg rating over the past 8 weeks
- Compute trend: is the rating going up, down, or stable? (linear regression slope over the 8 data points, or simpler: compare last 2 weeks avg to first 2 weeks avg)
- Return:
```typescript
{
  meetings: {
    title: string,
    type: MeetingType,
    occurrencesPerMonth: number,
    monthlyCost: number,
    yearlyCost: number,
    currentAvgRating: number | null,  // last 2 weeks
    previousAvgRating: number | null, // 6-8 weeks ago
    trend: "improving" | "stable" | "declining" | "new",
    couldBeEmailPct: number,
    weeklyRatings: { week: string, avgRating: number | null }[],  // 8 weeks of data
  }[]
}
```

### Task 7: Recurring Scorecard Page

**Files:**
- Create: `src/app/dashboard/scorecard/page.tsx` — new page
- Create: `src/components/scorecard-table.tsx` — "use client" component
  - Table: Title | Type | Frequency | Monthly Cost | Rating | Trend | Email%
  - Trend column: green up arrow (improving), yellow dash (stable), red down arrow (declining), gray "NEW"
  - Rating column: color-coded (green >3.5, yellow 2.5-3.5, red <2.5)
  - Expandable row showing weekly rating sparkline (small inline bar chart of 8 weeks)
  - Sort by: cost (default), rating, trend
- Modify: `src/app/dashboard/layout.tsx` — add "Scorecard" nav item with `ListChecks` icon from lucide-react, placed between Reports and Analytics

---

## Phase 4: Pattern Detection Engine (Tasks 8–11)

### Task 8: Pattern Detection Module

**Files:**
- Create: `src/lib/pattern-detector.ts`

Core function:
```typescript
export interface DetectedPattern {
  type: string;           // e.g. "recurring_degradation", "expensive_low_rated", etc.
  severity: "high" | "medium" | "low";
  title: string;          // human-readable headline
  description: string;    // detailed explanation
  meetingTitle?: string;   // which meeting this applies to
  estimatedSavings?: number;  // monthly $ savings if acted on
  recommendation: string; // what to do about it
}

export function detectPatterns(
  meetings: Meeting[],
  ratings: Rating[],
  user: User
): DetectedPattern[]
```

Patterns to detect (each as a function inside the module):

1. **recurring_degradation** — recurring meeting with avg rating declining over 4+ weeks. Severity: high if drop > 1.5 points, medium if > 0.8.
2. **expensive_low_rated** — meetings costing >$200 with avg rating <2.5. Severity: high.
3. **could_be_email** — recurring meetings where >50% of ratings flag couldBeEmail. Severity: high if cost >$500/month.
4. **meeting_inflation** — total meeting hours up >15% week-over-week for 3+ consecutive weeks. Severity: medium.
5. **over_invited** — user rates >70% of their meetings <2.5. Severity: medium. (Self-detection: "you might be in too many meetings")
6. **silent_tax** — meetings where organizer rates 4+ but other attendees average <2.5 (needs team data). Severity: medium.
7. **stale_recurring** — recurring meetings running 90+ days with no end date and avg rating <3. Severity: low.
8. **focus_erosion** — days with <2 hours uninterrupted focus time increasing over 4 weeks. Severity: medium.
9. **schedule_clustering** — >60% of meetings packed into same 3-hour window. Severity: low.
10. **no_agenda_penalty** — meetings without hadAgenda=true score 40%+ lower on average. Severity: low.

### Task 9: Patterns API

**Files:**
- Create: `src/app/api/analytics/patterns/route.ts`

GET endpoint. Calls `detectPatterns()` with user's meetings, ratings. Returns array of DetectedPattern sorted by estimated savings (high to low). Requires auth.

### Task 10: Pattern Alerts Component

**Files:**
- Create: `src/components/pattern-alerts.tsx` — "use client" component
  - Fetches from /api/analytics/patterns on mount
  - Shows a feed of detected patterns
  - Each pattern is a bordered box with:
    - Severity indicator (red/yellow/green dot)
    - Title in bold monospace
    - Description
    - Estimated savings in emerald if applicable
    - Recommendation text
  - Collapsible: shows top 3 by default, "Show all (N)" to expand
  - Loading skeleton while fetching

### Task 11: Add Patterns to Dashboard

**Files:**
- Modify: `src/app/dashboard/page.tsx` — add PatternAlerts component after the metric cards (before the chart). Only render when meetings exist. Section heading: "INSIGHTS"

---

## Phase 5: Recommendation Engine (Tasks 12–13)

### Task 12: Recommendation Module

**Files:**
- Create: `src/lib/recommendation-engine.ts`

Builds on patterns but generates specific, actionable recommendations with dollar savings.

```typescript
export interface Recommendation {
  id: string;
  priority: "high" | "medium" | "low";
  action: "cancel" | "reduce_frequency" | "shorten" | "remove_attendees" | "convert_async" | "add_agenda" | "set_end_date" | "consolidate" | "review";
  title: string;        // e.g. "Cancel Weekly Status Sync"
  description: string;
  meetingTitle: string;
  monthlySavings: number;
  annualSavings: number;
  confidence: number;   // 0-1 how confident the recommendation is
}

export function generateRecommendations(
  meetings: Meeting[],
  ratings: Rating[],
  patterns: DetectedPattern[]
): Recommendation[]
```

Recommendation triggers:
- **cancel**: avg rating <2 for 4+ weeks AND recurring → "Cancel [title] — save $X/month"
- **reduce_frequency**: weekly recurring with declining ratings → "Move to biweekly — save $X/month"
- **shorten**: 60min meetings where engagement drops (if data available) → "Shorten to 45min"
- **remove_attendees**: if team data shows specific people rate <2 consistently → "Consider making optional for N people"
- **convert_async**: >60% couldBeEmail → "Replace with async update — save $X/month"
- **add_agenda**: meetings without agenda score significantly lower → "Add agenda to improve score"
- **set_end_date**: recurring 90+ days, no review → "Set end date, review quarterly"

### Task 13: Recommendations API + Component

**Files:**
- Create: `src/app/api/analytics/recommendations/route.ts` — GET endpoint
- Create: `src/components/recommendation-list.tsx` — "use client" component
  - Fetches from /api/analytics/recommendations
  - Each recommendation is a row:
    - Priority badge (HIGH/MED/LOW)
    - Action icon (cancel=X, reduce=↓, shorten=←, etc.)
    - Title + description
    - Monthly savings in large emerald monospace
    - Annual savings in smaller text
  - Sorted by savings descending
  - Total potential savings at the top: "TOTAL SAVINGS POTENTIAL: $X,XXX/month"

---

## Phase 6: Enhanced Reports (Tasks 14–15)

### Task 14: Weekly Report v2

**Files:**
- Modify: `src/app/api/report/weekly/route.ts` — extend the report data to include:
  - `costByType`: breakdown of cost per meeting type
  - `topPatterns`: top 3 detected patterns with savings
  - `topRecommendation`: the single highest-savings recommendation
  - `recurringTrends`: for each recurring meeting, current rating + trend direction
- Modify: `src/lib/resend.ts` — update `sendWeeklyReportEmail` HTML template to include:
  - Cost-by-type mini table
  - "Pattern of the week" section with the top pattern
  - "Recommendation" section with the top suggestion
  - Recurring meeting trend arrows
- Modify: `src/components/weekly-summary.tsx` — update to display the new fields
- Modify: `src/app/dashboard/report/page.tsx` — display cost-by-type breakdown on report page

### Task 15: Monthly Deep-Dive Report

**Files:**
- Create: `src/app/api/report/monthly/route.ts` — generates a comprehensive monthly report:
  - Month-over-month cost trend (current vs previous month)
  - Meeting inflation/deflation percentage
  - Best meeting of the month (highest rating × cost efficiency)
  - Worst meeting of the month (lowest rating × highest cost)
  - Focus time trend (4 weeks)
  - Total "could be email" savings potential
  - All patterns detected this month
  - All recommendations
  - Net meeting ROI if outcomes data exists
- Create: `src/app/dashboard/report/monthly/page.tsx` — monthly report view page
- Modify: `src/app/dashboard/report/page.tsx` — add tab/link to switch between Weekly and Monthly views

---

## Phase 7: Manager Dashboard (Task 16)

### Task 16: Manager Analytics Dashboard

**Files:**
- Create: `src/app/dashboard/manager/page.tsx` — dedicated manager analytics page
- Create: `src/app/api/analytics/manager/route.ts` — aggregates team-wide data:
  - Per-person meeting load (name, hours/week, cost, avg rating)
  - Per-type cost breakdown for the team
  - Team-wide patterns + recommendations
  - Cost-per-useful-hour metric: totalCost / hours rated 4+
  - Meeting organizer rankings (who creates best/worst meetings)
- Create: `src/components/manager-dashboard.tsx` — "use client" component with:
  - Team cost summary: 4 large monospace numbers (total spend, per person, useful hours, cost-per-useful-hour)
  - Per-person meeting load table with healthy/warning/danger indicators (healthy: <6h/week, warning: 6-8h, danger: >8h)
  - Cost-by-type horizontal bars for the team
  - Pattern alerts feed filtered to team-level patterns
  - Recommendation list with team-wide savings
  - Organizer leaderboard: who creates the most valuable meetings (avg rating × frequency)
- Modify: `src/app/dashboard/layout.tsx` — add "Manager" nav item (only show when user is team owner) with `Users` icon

---

## Phase 8: Supporting Features (Tasks 17–19)

### Task 17: Over-Invited Attendee Detection

**Files:**
- Create: `src/app/api/analytics/over-invited/route.ts` — for team owners, find team members who rate >70% of their meetings <2.5. Return list with: name, email, low-rated count, total count, percentage, estimated savings if removed from low-rated recurring meetings.
- Integrate results into the manager dashboard patterns feed.

### Task 18: Calendar Fragmentation Score

**Files:**
- Create: `src/app/api/analytics/fragmentation/route.ts` — for each weekday, count free-time blocks between meetings. Score: % of free blocks that are <45min (too short for deep work). Return daily scores + weekly average.
- Create: `src/components/fragmentation-score.tsx` — small display showing the fragmentation percentage. Low = good (lots of long blocks). High = bad (time is chopped up).
- Modify: `src/app/dashboard/page.tsx` — add fragmentation score near focus meter.

### Task 19: Shareable Team Report

**Files:**
- Create: `src/app/api/report/share/route.ts` — POST generates a unique token, stores it. GET with token returns a read-only report view (no auth needed).
- Create: `src/app/report/[token]/page.tsx` — public read-only report page (outside dashboard layout). Shows weekly or monthly report data. Branded with MeetingROI. No editing, no auth required.
- Modify: `src/app/dashboard/report/page.tsx` — add "Share Report" button that generates a link.

---

## Execution Order

**Phase 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8**

Each phase must build and compile before moving to the next. Phase 4 (patterns) depends on Phase 1 (classification). Phase 5 (recommendations) depends on Phase 4 (patterns). Phase 6 (reports) depends on Phases 4 + 5. Phase 7 (manager dashboard) depends on all previous phases.

Build verification: `npx next build` after each phase.
Schema push: `DATABASE_URL=... npx drizzle-kit push` after Tasks 2.

---

## Post-Implementation Checklist

- [ ] All new API routes have Zod validation
- [ ] All new pages have loading skeletons
- [ ] All new client components have AbortController cleanup on fetch
- [ ] All new DB queries use Promise.all where possible
- [ ] Dark theme consistent across all new UI
- [ ] Empty states are helpful (not just "no data")
- [ ] `npm run build` passes with zero errors
- [ ] Schema pushed to Neon
