import {
  pgTable,
  uuid,
  text,
  numeric,
  pgEnum,
  timestamp,
  integer,
  boolean,
  jsonb,
  date,
  unique,
} from "drizzle-orm/pg-core";

export const planEnum = pgEnum("plan", ["free", "team", "company"]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("email_verified"),
  name: text("name"),
  image: text("image"),
  hourlyRate: numeric("hourly_rate", { precision: 10, scale: 2 }).default("75"),
  plan: planEnum("plan").default("free"),
  stripeCustomerId: text("stripe_customer_id"),
  teamId: uuid("team_id"), // FK to teams, no inline ref to avoid circular dep
  departmentId: uuid("department_id"),
  role: text("role"),
  isAnonymousRating: boolean("is_anonymous_rating").default(false),
  calendarProvider: text("calendar_provider").default("google"),
  googleAccessToken: text("google_access_token"),
  googleRefreshToken: text("google_refresh_token"),
  syncCalendarIds: text("sync_calendar_ids").array(),
  syncMinAttendees: integer("sync_min_attendees").default(2),
  syncSkipAllDay: boolean("sync_skip_all_day").default(true),
  syncSkipKeywords: text("sync_skip_keywords").array(),
  syncStartDate: date("sync_start_date"),
  onboardingComplete: boolean("onboarding_complete").default(false),
  trackingPaused: boolean("tracking_paused").default(false),
  trackingDays: text("tracking_days").array(),  // ["mon","tue","wed","thu","fri"] — which days to track. null = mon-fri
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const teams = pgTable("teams", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  ownerId: uuid("owner_id").references(() => users.id),
  defaultHourlyRate: numeric("default_hourly_rate", {
    precision: 10,
    scale: 2,
  }).default("75"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  slackBotToken: text("slack_bot_token"),
  slackChannelId: text("slack_channel_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const meetings = pgTable("meetings", {
  id: uuid("id").defaultRandom().primaryKey(),
  googleEventId: text("google_event_id").notNull(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  title: text("title"),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  attendeeCount: integer("attendee_count").default(1).notNull(),
  attendeeEmails: text("attendee_emails").array(),
  isRecurring: boolean("is_recurring").default(false),
  organizerEmail: text("organizer_email"),
  estimatedCost: numeric("estimated_cost", { precision: 10, scale: 2 }),
  meetingType: text("meeting_type"),
  policyViolations: jsonb("policy_violations"),
  participationData: jsonb("participation_data"),
  dismissed: boolean("dismissed").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const ratings = pgTable(
  "ratings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    meetingId: uuid("meeting_id")
      .references(() => meetings.id)
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    score: integer("score").notNull(),
    couldBeEmail: boolean("could_be_email").default(false),
    hadAgenda: boolean("had_agenda"),
    hadActionItems: boolean("had_action_items"),
    startedOnTime: boolean("started_on_time"),
    participationBalanced: boolean("participation_balanced"),
    ratedAt: timestamp("rated_at").defaultNow().notNull(),
  },
  (t) => [unique().on(t.meetingId, t.userId)]
);

export const weeklyReports = pgTable("weekly_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  teamId: uuid("team_id").references(() => teams.id),
  weekStart: date("week_start").notNull(),
  totalMeetings: integer("total_meetings").default(0),
  totalHours: numeric("total_hours", { precision: 10, scale: 2 }).default("0"),
  totalCost: numeric("total_cost", { precision: 10, scale: 2 }).default("0"),
  avgRating: numeric("avg_rating", { precision: 3, scale: 2 }),
  pctUnnecessary: numeric("pct_unnecessary", { precision: 5, scale: 2 }),
  couldBeEmailCount: integer("could_be_email_count").default(0),
  topCostlyMeetings: jsonb("top_costly_meetings"),
  generatedAt: timestamp("generated_at").defaultNow().notNull(),
});

// Departments for role-based rates
export const departments = pgTable("departments", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id")
    .references(() => teams.id)
    .notNull(),
  name: text("name").notNull(),
  hourlyRate: numeric("hourly_rate", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Meeting-free day tracking for streaks
export const meetingFreeDays = pgTable(
  "meeting_free_days",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    date: date("date").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [unique().on(t.userId, t.date)]
);

// Meeting policies for teams
export const meetingPolicies = pgTable("meeting_policies", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id")
    .references(() => teams.id)
    .notNull(),
  maxDurationMinutes: integer("max_duration_minutes"),
  maxAttendees: integer("max_attendees"),
  requireAgenda: boolean("require_agenda").default(false),
  recurringReviewDays: integer("recurring_review_days").default(90),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Action items from meetings
export const actionItems = pgTable("action_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  meetingId: uuid("meeting_id")
    .references(() => meetings.id)
    .notNull(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  text: text("text").notNull(),
  assigneeEmail: text("assignee_email"),
  completed: boolean("completed").default(false),
  dueDate: date("due_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Meeting outcomes for ROI calculation
export const meetingOutcomes = pgTable(
  "meeting_outcomes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    meetingId: uuid("meeting_id")
      .references(() => meetings.id)
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    decisionsCount: integer("decisions_count").default(0),
    estimatedValueGenerated: numeric("estimated_value_generated", {
      precision: 10,
      scale: 2,
    }),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [unique().on(t.meetingId, t.userId)]
);

// Outgoing webhooks
export const webhooks = pgTable("webhooks", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  url: text("url").notNull(),
  events: text("events").array().notNull(),
  secret: text("secret").notNull(),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// API keys for public API
export const apiKeys = pgTable("api_keys", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Day exclusion tracking
export const excludedDays = pgTable("excluded_days", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  date: date("date").notNull(),
  reason: text("reason"),  // optional: "Holiday", "Sick", "PTO", "Conference", custom
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [unique().on(t.userId, t.date)]);

// NextAuth adapter tables
export const accounts = pgTable("accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  type: text("type").notNull(),
  provider: text("provider").notNull(),
  providerAccountId: text("provider_account_id").notNull(),
  refresh_token: text("refresh_token"),
  access_token: text("access_token"),
  expires_at: integer("expires_at"),
  token_type: text("token_type"),
  scope: text("scope"),
  id_token: text("id_token"),
  session_state: text("session_state"),
});

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  expires: timestamp("expires").notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires").notNull(),
  },
  (t) => [unique().on(t.identifier, t.token)]
);
