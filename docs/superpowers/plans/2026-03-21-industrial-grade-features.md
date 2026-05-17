# MeetingROI Industrial-Grade Features — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Elevate MeetingROI from MVP to industrial-grade SaaS by implementing 23 features across 3 tiers — production readiness, differentiation, and enterprise.

**Architecture:** Each tier builds on the previous. Tier 1 extends the existing Drizzle schema, API routes, and dashboard pages. Tier 2 adds new subsystems (Chrome extension scaffold, policy engine). Tier 3 adds enterprise concerns (SSO, API, AI). All features follow the existing patterns: server components by default, `"use client"` only for interactivity, Zod validation on all inputs, monospace dark theme.

**Tech Stack:** Next.js 16 + Drizzle/Neon + NextAuth v5 + Recharts + Resend + Stripe + Zod

---

## TIER 1: Production Readiness (Tasks 1–10)

### Task 1: Schema Extensions for Teams, Roles, and Departments

**Files:**
- Modify: `src/lib/db/schema.ts`

- [ ] **Step 1: Add departments table and role-based rates**

```typescript
// Add to schema.ts

export const departments = pgTable("departments", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id").references(() => teams.id).notNull(),
  name: text("name").notNull(),
  hourlyRate: numeric("hourly_rate", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

- [ ] **Step 2: Add columns to users table for department and role**

Add to `users`: `departmentId UUID`, `role TEXT` (e.g. "engineer", "manager", "exec"), `isAnonymousRating BOOLEAN default false`.

- [ ] **Step 3: Add meeting_free_days table for streak tracking**

```typescript
export const meetingFreeDays = pgTable("meeting_free_days", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  date: date("date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [unique().on(t.userId, t.date)]);
```

- [ ] **Step 4: Add meeting_policies table**

```typescript
export const meetingPolicies = pgTable("meeting_policies", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id").references(() => teams.id).notNull(),
  maxDurationMinutes: integer("max_duration_minutes"),
  maxAttendees: integer("max_attendees"),
  requireAgenda: boolean("require_agenda").default(false),
  recurringReviewDays: integer("recurring_review_days").default(90),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

- [ ] **Step 5: Push schema to database**

Run: `npx drizzle-kit push`

- [ ] **Step 6: Commit**

---

### Task 2: Role-Based Salary Rates (#5 in feature list)

**Files:**
- Modify: `src/lib/db/schema.ts` (done in Task 1)
- Create: `src/app/api/departments/route.ts`
- Modify: `src/app/dashboard/settings/page.tsx`
- Create: `src/app/dashboard/settings/departments-form.tsx`
- Modify: `src/lib/google-calendar.ts` — use department rate when calculating cost
- Modify: `src/lib/cost-calculator.ts` — add `resolveHourlyRate` function

- [ ] **Step 1: Add resolveHourlyRate to cost-calculator.ts**

```typescript
export function resolveHourlyRate(
  attendeeEmail: string,
  teamMembers: { email: string; hourlyRate: string | null; departmentRate: string | null }[],
  defaultRate: number
): number {
  const member = teamMembers.find(m => m.email === attendeeEmail);
  if (member?.hourlyRate) return parseFloat(member.hourlyRate);
  if (member?.departmentRate) return parseFloat(member.departmentRate);
  return defaultRate;
}
```

- [ ] **Step 2: Create departments CRUD API route**

`POST /api/departments` — create/update department with name + hourly rate.
`GET /api/departments` — list departments for user's team.
`DELETE /api/departments` — remove department.

- [ ] **Step 3: Build departments management UI in settings page**

Add a "Departments & Rates" section to settings with inline editable rows.

- [ ] **Step 4: Update google-calendar.ts sync to use per-attendee rates**

When calculating cost, look up each attendee email against team members, use their department/personal rate.

- [ ] **Step 5: Commit**

---

### Task 3: Slack Integration for Ratings + Summaries (#1)

**Files:**
- Create: `src/lib/slack.ts`
- Create: `src/app/api/slack/install/route.ts`
- Create: `src/app/api/slack/callback/route.ts`
- Create: `src/app/api/slack/interact/route.ts`
- Modify: `src/lib/db/schema.ts` — add `slackWebhookUrl`, `slackChannelId` to teams
- Modify: `src/app/dashboard/settings/page.tsx` — add Slack connect section

- [ ] **Step 1: Install @slack/web-api**

Run: `npm install @slack/web-api`

- [ ] **Step 2: Add Slack columns to teams table**

Add `slackWebhookUrl TEXT`, `slackBotToken TEXT`, `slackChannelId TEXT` to `teams`.

- [ ] **Step 3: Create src/lib/slack.ts**

Functions: `sendRatingPrompt(meeting, channelId, token)` — posts a Slack message with meeting cost and 1-5 rating buttons as Block Kit interactive elements. `sendWeeklySummary(report, channelId, token)` — posts formatted weekly cost report.

- [ ] **Step 4: Create Slack OAuth install/callback routes**

`/api/slack/install` — redirects to Slack OAuth with `incoming-webhook,chat:write` scopes.
`/api/slack/callback` — exchanges code for token, stores in team record.

- [ ] **Step 5: Create Slack interaction handler**

`POST /api/slack/interact` — handles button clicks from rating prompts, upserts rating.

- [ ] **Step 6: Add Slack section to settings page**

Show "Connect Slack" button or connected status. Channel selector.

- [ ] **Step 7: Hook into post-sync flow**

After sync detects a recently-ended meeting, send Slack rating prompt if team has Slack configured.

- [ ] **Step 8: Commit**

---

### Task 4: Meeting Load Heatmap (#2)

**Files:**
- Create: `src/components/meeting-heatmap.tsx`
- Create: `src/app/api/analytics/heatmap/route.ts`
- Modify: `src/app/dashboard/page.tsx` — add heatmap section

- [ ] **Step 1: Create heatmap API route**

`GET /api/analytics/heatmap` — queries meetings for past 4 weeks, groups by day-of-week (0-6) × hour (0-23), returns a 7×24 matrix of `{ count, totalCost, avgDuration }`.

- [ ] **Step 2: Build heatmap component**

Client component using a CSS grid (7 cols × time rows). Each cell colored by intensity using emerald scale (`bg-[#0a0a1a]` → `bg-[#34d399]`). Tooltip shows count + cost on hover. Day labels (Mon–Sun) on X axis, hour labels on Y axis.

- [ ] **Step 3: Add heatmap to dashboard**

Add below the cost chart. Section heading: "MEETING LOAD".

- [ ] **Step 4: Commit**

---

### Task 5: Team/Department Benchmarking (#3)

**Files:**
- Create: `src/app/dashboard/analytics/page.tsx`
- Create: `src/app/api/analytics/benchmarks/route.ts`
- Create: `src/components/benchmark-chart.tsx`
- Modify: `src/app/dashboard/layout.tsx` — add "Analytics" nav item

- [ ] **Step 1: Create benchmarks API route**

`GET /api/analytics/benchmarks` — for the user's team, aggregate meetings by department: total cost, total hours, meeting count, avg rating, could-be-email %. Return sorted by cost.

- [ ] **Step 2: Build benchmark chart component**

Horizontal bar chart (Recharts) showing cost per department. Table below with all metrics. Highlight departments above team average.

- [ ] **Step 3: Create analytics page**

New page at `/dashboard/analytics` with the benchmark chart + table. Add "Analytics" link (with `TrendingUp` icon) to dashboard sidebar nav.

- [ ] **Step 4: Commit**

---

### Task 6: Recurring Meeting Audit (#4)

**Files:**
- Create: `src/app/dashboard/audit/page.tsx`
- Create: `src/app/api/analytics/recurring-audit/route.ts`
- Modify: `src/app/dashboard/layout.tsx` — add "Audit" nav item

- [ ] **Step 1: Create recurring audit API route**

`GET /api/analytics/recurring-audit` — find all recurring meetings for the user. For each, calculate: total cost over last 30 days, occurrence count, avg rating, could-be-email count. Flag meetings with avg rating < 3 or could-be-email > 50%. Sort by cost descending.

- [ ] **Step 2: Build audit page**

Table of recurring meetings with columns: Title, Occurrences/mo, Monthly Cost, Yearly Cost, Avg Rating, % Could-be-email, Status badge (OK / REVIEW / CUT). Monospace numbers. Red highlight for flagged meetings. Add "Audit" link to sidebar.

- [ ] **Step 3: Commit**

---

### Task 7: CSV/PDF Export (#6)

**Files:**
- Create: `src/app/api/export/csv/route.ts`
- Create: `src/app/api/export/report/route.ts`
- Create: `src/lib/export.ts`
- Modify: `src/app/dashboard/report/page.tsx` — add export buttons
- Modify: `src/app/dashboard/meetings/page.tsx` — add export button

- [ ] **Step 1: Create export utility lib**

`src/lib/export.ts` — `generateMeetingsCsv(meetings)` returns CSV string with headers: Date, Title, Duration, Attendees, Cost, Rating, Could Be Email. `generateReportCsv(reports)` returns CSV string of weekly reports.

- [ ] **Step 2: Create CSV export API route**

`GET /api/export/csv?type=meetings|reports&from=DATE&to=DATE` — returns CSV file with `Content-Type: text/csv` and `Content-Disposition: attachment`.

- [ ] **Step 3: Create report export API route**

`GET /api/export/report?weekStart=DATE` — generates an HTML report and returns it. Can be printed to PDF by the browser.

- [ ] **Step 4: Add export buttons to meetings page and report page**

Small "EXPORT CSV" button on meetings list. "EXPORT" button on weekly report page.

- [ ] **Step 5: Commit**

---

### Task 8: Admin Dashboard / Org-Wide Analytics (#7)

**Files:**
- Create: `src/app/dashboard/admin/page.tsx`
- Create: `src/app/api/analytics/org/route.ts`
- Modify: `src/app/dashboard/layout.tsx` — add "Admin" nav item (visible to team owners only)

- [ ] **Step 1: Create org analytics API route**

`GET /api/analytics/org` — requires team owner. Aggregate all team members' meetings: total spend, total hours, avg cost per person, top 10 most expensive meetings, worst-rated meetings, month-over-month trend. Only accessible to team owner.

- [ ] **Step 2: Build admin dashboard page**

Large monospace numbers at top: Total Team Spend, Avg Per Person, Total Hours, Meetings This Month. Below: top expensive meetings table, worst-rated meetings table, per-person cost breakdown. All monospace, dark theme.

- [ ] **Step 3: Add admin nav link**

Conditionally show "Admin" link in sidebar when user is team owner (`teams.ownerId === session.user.id`).

- [ ] **Step 4: Commit**

---

### Task 9: Meeting-Free Day Tracking & Streaks (#8)

**Files:**
- Create: `src/app/api/analytics/streaks/route.ts`
- Create: `src/components/streak-display.tsx`
- Modify: `src/app/dashboard/page.tsx` — add streak display
- Modify: `src/app/api/sync/route.ts` — compute meeting-free days after sync

- [ ] **Step 1: Create streaks API route**

`GET /api/analytics/streaks` — compute meeting-free weekdays in the last 30 days. Calculate current streak (consecutive meeting-free weekdays ending today/yesterday). Return: `{ currentStreak, longestStreak, totalFreeDays, last30Days: boolean[] }`.

- [ ] **Step 2: Build streak display component**

Shows current streak as a large number with "days" label. 30-day calendar strip below — filled squares for meeting-free days, empty for meeting days. Emerald for free days, muted for meeting days.

- [ ] **Step 3: Update sync to track meeting-free days**

After syncing, check each weekday in the past 30 days. If no meetings on a date, insert into `meetingFreeDays` table.

- [ ] **Step 4: Add streak display to dashboard**

Place between metrics and chart.

- [ ] **Step 5: Commit**

---

### Task 10: Anonymous Feedback + Outlook Support Prep (#9, #10)

**Files:**
- Modify: `src/app/dashboard/settings/page.tsx` — add anonymous toggle
- Modify: `src/app/api/settings/route.ts` — handle anonymous preference
- Modify: `src/app/api/rate/[meetingId]/route.ts` — strip userId from response if anonymous
- Modify: `src/app/api/analytics/benchmarks/route.ts` — exclude anonymous user identity from team reports
- Create: `src/lib/outlook-calendar.ts` — stub/scaffold for Outlook support

- [ ] **Step 1: Add anonymous rating toggle to settings**

New section "Privacy" with toggle: "Make my ratings anonymous to team admins."

- [ ] **Step 2: Update settings API to persist anonymous preference**

Save `isAnonymousRating` boolean on user record.

- [ ] **Step 3: Update analytics routes to respect anonymity**

When aggregating ratings for team/admin views, replace anonymous users' names with "Anonymous".

- [ ] **Step 4: Scaffold Outlook calendar module**

Create `src/lib/outlook-calendar.ts` with exported stub functions matching google-calendar.ts interface: `syncOutlookEvents(userId)`. Add `calendarProvider` enum column to users table ("google" | "outlook"). This prepares the architecture without full implementation.

- [ ] **Step 5: Commit**

---

## TIER 2: Differentiating Features (Tasks 11–17)

### Task 11: Real-Time Cost Ticker Chrome Extension Scaffold (#11)

**Files:**
- Create: `chrome-extension/manifest.json`
- Create: `chrome-extension/content.js`
- Create: `chrome-extension/popup.html`
- Create: `chrome-extension/popup.js`
- Create: `chrome-extension/styles.css`

- [ ] **Step 1: Create Chrome extension manifest v3**

Manifest with permissions for `activeTab`, content scripts matching `meet.google.com/*`, `zoom.us/*`, `teams.microsoft.com/*`.

- [ ] **Step 2: Build content script — floating cost ticker**

Injects a fixed-position element in bottom-right of video call pages. Reads meeting start time from page or URL params. Calculates cost as `elapsed_seconds / 3600 * attendees * rate`. Updates every second. Green monospace digits on dark background matching MeetingROI brand.

- [ ] **Step 3: Build popup for configuration**

API URL input, API key/token input, hourly rate, default attendee count. Stored in `chrome.storage.sync`.

- [ ] **Step 4: Commit**

---

### Task 12: Calendar-Embedded Cost Display Extension (#12)

**Files:**
- Modify: `chrome-extension/manifest.json` — add Google Calendar content script
- Create: `chrome-extension/calendar-overlay.js`

- [ ] **Step 1: Add Google Calendar content script**

Match `calendar.google.com/*`. On page load, scan for event elements. For each event, read title/duration/attendee count from DOM. Calculate cost. Inject a small emerald cost label (`$XXX`) next to each event title.

- [ ] **Step 2: Handle event detail panel**

When an event detail popover opens, inject a full cost breakdown card: duration × attendees × rate = cost. If recurring, show monthly/yearly projection.

- [ ] **Step 3: Commit**

---

### Task 13: Meeting Policy Enforcement (#13)

**Files:**
- Modify: `src/lib/db/schema.ts` (done in Task 1)
- Create: `src/app/api/policies/route.ts`
- Create: `src/app/dashboard/settings/policies-form.tsx`
- Modify: `src/app/dashboard/settings/page.tsx`
- Create: `src/components/policy-badge.tsx`
- Modify: `src/components/meeting-card.tsx` — show policy violations

- [ ] **Step 1: Create policies CRUD API**

`GET/POST/PUT /api/policies` — manage meeting policies for the team. Only team owner can modify. Fields: maxDurationMinutes, maxAttendees, requireAgenda, recurringReviewDays.

- [ ] **Step 2: Build policies form in settings**

Section: "Meeting Policies". Inputs for max duration (dropdown: 15/30/45/60/90/120 min), max attendees (number), require agenda (toggle), recurring review interval (dropdown: 30/60/90 days).

- [ ] **Step 3: Build policy badge component**

Small badge shown on meeting cards when a policy is violated: "OVER LIMIT" (too long), "TOO MANY" (attendees), "NO AGENDA", "STALE RECURRING".

- [ ] **Step 4: Add policy check to sync flow**

After syncing meetings, check each against team policies. Store violations as a JSON field on the meeting record (or compute on-the-fly in queries).

- [ ] **Step 5: Commit**

---

### Task 14: Focus Time Tracking (#14)

**Files:**
- Create: `src/app/api/analytics/focus-time/route.ts`
- Create: `src/components/focus-meter.tsx`
- Modify: `src/app/dashboard/page.tsx` — add focus time metric

- [ ] **Step 1: Create focus time API**

`GET /api/analytics/focus-time` — for each weekday in the past 4 weeks, calculate: working hours (9am-6pm = 9 hrs), subtract meeting hours, remainder = focus time. Return daily breakdown + weekly averages + meeting-to-focus ratio.

- [ ] **Step 2: Build focus meter component**

Vertical bar or gauge showing meeting % vs focus % for the current week. Large monospace number: "4.2h focus today". Color: emerald for focus, muted for meetings. Sparkline of daily focus time over past 4 weeks.

- [ ] **Step 3: Add to dashboard**

Add as a 5th metric or a standalone section. Show the meeting/focus ratio prominently.

- [ ] **Step 4: Commit**

---

### Task 15: Multi-Factor Meeting Effectiveness Score (#15)

**Files:**
- Modify: `src/lib/db/schema.ts` — extend ratings table
- Create: `src/lib/meeting-score.ts`
- Modify: `src/components/rating-stars.tsx` — add additional factors
- Create: `src/components/meeting-score-badge.tsx`

- [ ] **Step 1: Extend ratings with additional factors**

Add to `ratings`: `hadAgenda BOOLEAN`, `hadActionItems BOOLEAN`, `startedOnTime BOOLEAN`, `participationBalanced BOOLEAN`. These are optional — backwards compatible with existing 1-5 score.

- [ ] **Step 2: Create meeting score calculator**

`src/lib/meeting-score.ts` — compute a composite "Meeting Health Score" (0-100) from: base rating (40% weight), had agenda (+15), had action items (+15), started on time (+15), participation balanced (+15). Return score + grade (A/B/C/D/F).

- [ ] **Step 3: Update rating stars component**

Below the star rating, add optional toggles (collapsed by default, expandable): "Had agenda?", "Action items?", "Started on time?", "Balanced participation?". Small inline toggles.

- [ ] **Step 4: Build meeting score badge**

Shows letter grade (A-F) with color coding. Used on meeting cards and detail pages.

- [ ] **Step 5: Commit**

---

### Task 16: Action Item Tracking (#16)

**Files:**
- Modify: `src/lib/db/schema.ts` — add actionItems table
- Create: `src/app/api/action-items/route.ts`
- Create: `src/components/action-item-list.tsx`
- Modify: `src/app/dashboard/meetings/[id]/page.tsx` — add action items section

- [ ] **Step 1: Add action_items table**

```typescript
export const actionItems = pgTable("action_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  meetingId: uuid("meeting_id").references(() => meetings.id).notNull(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  text: text("text").notNull(),
  assigneeEmail: text("assignee_email"),
  completed: boolean("completed").default(false),
  dueDate: date("due_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

- [ ] **Step 2: Create action items CRUD API**

`GET /api/action-items?meetingId=X` — list for meeting.
`POST /api/action-items` — create with `{ meetingId, text, assigneeEmail, dueDate }`.
`PATCH /api/action-items` — toggle completed, update text.
`DELETE /api/action-items` — remove.

- [ ] **Step 3: Build action item list component**

Inline editable list. Checkbox to mark done. Monospace text. Add new item input at bottom. Assignee shown as email badge.

- [ ] **Step 4: Add to meeting detail page**

New section below rating: "ACTION ITEMS". Shows the list component.

- [ ] **Step 5: Commit**

---

### Task 17: Zapier/Webhook Integrations (#17)

**Files:**
- Modify: `src/lib/db/schema.ts` — add webhooks table
- Create: `src/app/api/webhooks/outgoing/route.ts`
- Create: `src/lib/webhook-dispatcher.ts`
- Create: `src/app/dashboard/settings/webhooks-form.tsx`
- Modify: `src/app/dashboard/settings/page.tsx`

- [ ] **Step 1: Add webhooks table**

```typescript
export const webhooks = pgTable("webhooks", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  url: text("url").notNull(),
  events: text("events").array().notNull(), // ["meeting.synced", "rating.created", "report.generated"]
  secret: text("secret").notNull(),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

- [ ] **Step 2: Create webhook dispatcher**

`src/lib/webhook-dispatcher.ts` — `dispatchWebhook(userId, event, payload)`. Looks up active webhooks for user matching event type. POSTs JSON payload with HMAC signature header. Fire-and-forget with error logging.

- [ ] **Step 3: Create webhook management API**

`GET/POST/DELETE /api/webhooks/outgoing` — CRUD for user's webhooks.

- [ ] **Step 4: Build webhook management UI in settings**

Add "Webhooks" section. List existing hooks with URL, events, active toggle. "Add Webhook" form with URL input and event checkboxes.

- [ ] **Step 5: Hook dispatcher into existing flows**

Call `dispatchWebhook` after: sync completes, rating submitted, weekly report generated.

- [ ] **Step 6: Commit**

---

## TIER 3: Enterprise Readiness (Tasks 18–23)

### Task 18: Public API with Key Auth (#19)

**Files:**
- Modify: `src/lib/db/schema.ts` — add apiKeys table
- Create: `src/app/api/v1/meetings/route.ts`
- Create: `src/app/api/v1/reports/route.ts`
- Create: `src/app/api/v1/analytics/route.ts`
- Create: `src/lib/api-auth.ts`
- Create: `src/app/dashboard/settings/api-keys-form.tsx`
- Modify: `src/app/dashboard/settings/page.tsx`

- [ ] **Step 1: Add API keys table and auth middleware**

`apiKeys` table: `id, userId, key (unique), name, lastUsedAt, createdAt`. `src/lib/api-auth.ts` — `authenticateApiKey(request)` extracts `Authorization: Bearer <key>` header, looks up user.

- [ ] **Step 2: Create public API endpoints**

`GET /api/v1/meetings?from=&to=` — list meetings with costs.
`GET /api/v1/reports?from=&to=` — list weekly reports.
`GET /api/v1/analytics` — summary stats (total cost, hours, meetings, rating).
All protected by API key auth. JSON responses.

- [ ] **Step 3: Build API key management UI**

Settings section: "API Keys". Generate new key (shown once). List existing keys with name, created date, last used. Revoke button.

- [ ] **Step 4: Commit**

---

### Task 19: SSO / SAML Stub (#18)

**Files:**
- Create: `src/lib/sso.ts`
- Modify: `src/app/dashboard/settings/page.tsx` — add SSO section for enterprise

- [ ] **Step 1: Create SSO configuration stub**

`src/lib/sso.ts` — exports `configureSAML(teamId, metadata)` and `handleSAMLCallback(samlResponse)` as stubs that throw "SSO coming soon". Settings page shows "Enterprise SSO" section with "Contact sales" link for Company plan users.

- [ ] **Step 2: Commit**

---

### Task 20: Meeting ROI Calculation — Value Side (#20)

**Files:**
- Modify: `src/lib/db/schema.ts` — add meetingOutcomes table
- Create: `src/app/api/outcomes/route.ts`
- Create: `src/components/outcome-form.tsx`
- Modify: `src/app/dashboard/meetings/[id]/page.tsx`
- Create: `src/components/roi-badge.tsx`

- [ ] **Step 1: Add meeting outcomes table**

```typescript
export const meetingOutcomes = pgTable("meeting_outcomes", {
  id: uuid("id").defaultRandom().primaryKey(),
  meetingId: uuid("meeting_id").references(() => meetings.id).notNull(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  decisionsCount: integer("decisions_count").default(0),
  estimatedValueGenerated: numeric("estimated_value_generated", { precision: 10, scale: 2 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [unique().on(t.meetingId, t.userId)]);
```

- [ ] **Step 2: Create outcomes API**

`POST /api/outcomes` — upsert outcome for a meeting. `GET /api/outcomes?meetingId=X`.

- [ ] **Step 3: Build outcome form component**

In meeting detail page: "MEETING VALUE" section. Inputs: decisions made (counter), estimated value generated ($), notes (textarea). Shows ROI = value / cost.

- [ ] **Step 4: Build ROI badge**

Shows "ROI: 3.2x" or "ROI: -$240" on meeting cards when outcome data exists. Green if positive, red if negative.

- [ ] **Step 5: Commit**

---

### Task 21: AI Meeting Summaries Scaffold (#21)

**Files:**
- Create: `src/lib/ai-summary.ts`
- Create: `src/app/api/meetings/[id]/summary/route.ts`
- Modify: `src/app/dashboard/meetings/[id]/page.tsx`

- [ ] **Step 1: Create AI summary module**

`src/lib/ai-summary.ts` — `generateMeetingSummary(meetingTitle, attendees, duration, notes)` — calls Anthropic API (or stubs if no key). Returns `{ summary, keyDecisions, actionItems }`. Uses `ANTHROPIC_API_KEY` env var.

- [ ] **Step 2: Create summary API route**

`POST /api/meetings/[id]/summary` — generates summary from meeting metadata + any user-provided notes. Stores result. `GET` returns stored summary.

- [ ] **Step 3: Add summary section to meeting detail**

"AI SUMMARY" section with generate button. Shows summary, key decisions, suggested action items once generated.

- [ ] **Step 4: Commit**

---

### Task 22: Speaker Time & Participation Analytics (#22)

**Files:**
- Modify: `src/lib/db/schema.ts` — add participation data fields to meetings
- Create: `src/components/participation-chart.tsx`
- Modify: `src/app/dashboard/meetings/[id]/page.tsx`

- [ ] **Step 1: Add participation data to meetings table**

Add `participationData JSONB` to meetings — stores `{ [email]: { talkTimeMinutes, questionsAsked } }`. This can be populated by future integrations (video call APIs) or manual entry.

- [ ] **Step 2: Build participation chart component**

Horizontal bar chart showing talk time per attendee. Highlights imbalanced meetings (one person > 60% of talk time). Shows a "Balance Score" (0-100, where 100 = perfectly equal).

- [ ] **Step 3: Add to meeting detail page**

"PARTICIPATION" section with the chart. Only visible when participationData exists.

- [ ] **Step 4: Commit**

---

### Task 23: Burnout / Work-Life Balance Indicators (#23)

**Files:**
- Create: `src/app/api/analytics/wellness/route.ts`
- Create: `src/components/wellness-indicator.tsx`
- Modify: `src/app/dashboard/page.tsx` — add wellness indicator

- [ ] **Step 1: Create wellness API route**

`GET /api/analytics/wellness` — analyze last 4 weeks of meetings. Calculate: avg meetings/day, % of days with >6 hours meetings, meetings outside 9-5, back-to-back meeting chains (no gap between consecutive meetings), avg gap between meetings. Return risk level: "healthy" / "watch" / "burnout-risk".

- [ ] **Step 2: Build wellness indicator component**

Subtle indicator on dashboard. Shows risk level with color: green/yellow/red. Expandable detail showing the factors. Monospace data. If "burnout-risk", show a prominent but tasteful warning.

- [ ] **Step 3: Add to dashboard**

Place near the streak display. Show wellness status for the current user.

- [ ] **Step 4: Commit**

---

## Execution Order

Each tier must compile (`npm run build`) before proceeding to the next.

**Tier 1 (Tasks 1–10):** Schema → Roles → Slack → Heatmap → Benchmarks → Audit → Export → Admin → Streaks → Anonymous/Outlook
**Tier 2 (Tasks 11–17):** Chrome ext → Calendar overlay → Policies → Focus time → Meeting score → Action items → Webhooks
**Tier 3 (Tasks 18–23):** Public API → SSO stub → ROI calc → AI summaries → Participation → Burnout

---

## Post-Implementation Checklist

- [ ] All 15+ new API routes have Zod validation
- [ ] All new pages have loading skeletons
- [ ] All new pages have error boundaries
- [ ] Dark theme consistent (monospace, emerald accents, dark borders)
- [ ] `npm run build` passes with zero errors
- [ ] Schema pushed to Neon with `npx drizzle-kit push`
