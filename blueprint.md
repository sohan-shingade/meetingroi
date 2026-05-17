# MeetingROI — Full Claude Code Blueprint

## The product

A SaaS that connects to Google Calendar, calculates the real dollar cost of every meeting (salary × attendees × duration), sends a 1-click "was this meeting useful?" poll after each one, and generates weekly reports showing managers which meetings are burning money and which are worth keeping. The viral hook: "Your team spent $47,000 on meetings last month. 38% were rated unnecessary."

---

## Why this wins

- **1-week MVP** — It's a calendar read + math + poll + dashboard. No complex AI, no scraping, no calling APIs.
- **Built-in viral loop** — The weekly report is so shareable that every manager who sees it wants it for their team. The "your meetings cost $X" number is a screenshot magnet.
- **Low churn** — Once teams establish the habit of rating meetings, the historical data becomes valuable and hard to leave.
- **Sells itself** — ROI pitch: "This tool costs $5/seat. It helped us cut 6 hours/week of useless meetings per person. At $75/hr average, that's $1,800/month saved per person."

---

## Pricing

| Tier       | Price            | What they get                                          |
|------------|------------------|--------------------------------------------------------|
| Free       | $0               | 1 user, 1 calendar, weekly summary email, 30-day data |
| Team       | $5/seat/mo       | Unlimited calendars, team dashboard, CSV export, Slack alerts, 1-year data |
| Company    | $12/seat/mo      | SSO, department rollups, manager views, API access, custom salary bands, unlimited data |

**Target $1k MRR:** 200 Team seats (≈10-20 teams) or 84 Company seats.

---

## Tech stack (all free tier)

```
Frontend:  Next.js 15 (App Router) + Tailwind + shadcn/ui → Vercel free tier
Backend:   Next.js API routes + Server Actions
Auth:      Supabase Auth (Google OAuth — users already signing in with Google)
Database:  Supabase Postgres (500MB free, more than enough for years of meeting data)
Calendar:  Google Calendar API (free, 1M requests/day)
Email:     Resend (100/day free — weekly reports)
Payments:  Stripe (no monthly fee, 2.9% + $0.30 per transaction)
Polling:   Custom — email/Slack with unique token links
Analytics: Plausible (free self-hosted) or PostHog free tier
Deploy:    Vercel free tier
```

**Monthly cost at MVP: $0.** Literally zero until you exceed Supabase free limits (~500+ users).

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│              NEXT.JS APP (Vercel)                    │
│                                                     │
│  ┌───────────┐  ┌────────────┐  ┌───────────────┐  │
│  │ Dashboard  │  │ Meeting    │  │ Weekly Report │  │
│  │ (charts,   │  │ Detail +   │  │ Generator     │  │
│  │  stats)    │  │ Poll View  │  │ (cron job)    │  │
│  └─────┬─────┘  └─────┬──────┘  └───────┬───────┘  │
│        │              │                  │          │
│  ┌─────▼──────────────▼──────────────────▼───────┐  │
│  │            API ROUTES / SERVER ACTIONS          │  │
│  │                                                │  │
│  │  POST /api/sync-calendar  (fetch events)       │  │
│  │  POST /api/rate-meeting   (submit poll)        │  │
│  │  GET  /api/report         (generate stats)     │  │
│  │  POST /api/webhooks/stripe                     │  │
│  └────────────────────┬──────────────────────────┘  │
└───────────────────────┼─────────────────────────────┘
                        │
        ┌───────────────┼───────────────┐
        │               │               │
   ┌────▼────┐   ┌──────▼──────┐  ┌─────▼─────┐
   │ Google  │   │  Supabase   │  │  Resend   │
   │ Calendar│   │  (Postgres  │  │  (weekly  │
   │ API     │   │   + Auth)   │  │   email)  │
   │ (free)  │   │  (free)     │  │  (free)   │
   └─────────┘   └─────────────┘  └───────────┘
```

---

## Database schema

```sql
-- Users and their salary info
create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text,
  avatar_url text,
  google_access_token text,        -- encrypted
  google_refresh_token text,       -- encrypted
  hourly_rate numeric default 75,  -- user sets this, default $75/hr
  currency text default 'USD',
  plan text default 'free' check (plan in ('free','team','company')),
  stripe_customer_id text,
  team_id uuid references teams(id),
  created_at timestamptz default now()
);

-- Teams (for Team/Company plans)
create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid references users(id),
  default_hourly_rate numeric default 75,
  stripe_subscription_id text,
  plan text default 'team',
  created_at timestamptz default now()
);

-- Synced calendar events
create table meetings (
  id uuid primary key default gen_random_uuid(),
  google_event_id text not null,
  user_id uuid references users(id) not null,
  title text,
  start_time timestamptz not null,
  end_time timestamptz not null,
  duration_minutes integer generated always as (
    extract(epoch from (end_time - start_time)) / 60
  ) stored,
  attendee_count integer default 1,
  attendee_emails text[],            -- for cross-referencing team members
  is_recurring boolean default false,
  organizer_email text,
  estimated_cost numeric,            -- calculated: (duration/60) * attendees * avg_hourly_rate
  created_at timestamptz default now(),
  unique(google_event_id, user_id)
);

-- Post-meeting ratings
create table ratings (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid references meetings(id) not null,
  user_id uuid references users(id) not null,
  score integer check (score between 1 and 5),  -- 1=waste, 5=essential
  could_be_email boolean default false,          -- "could this have been an email?"
  rated_at timestamptz default now(),
  unique(meeting_id, user_id)
);

-- Weekly report snapshots (for historical tracking)
create table weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  team_id uuid references teams(id),
  week_start date not null,
  total_meetings integer,
  total_hours numeric,
  total_cost numeric,
  avg_rating numeric,
  pct_unnecessary numeric,           -- % rated 1-2
  could_be_email_count integer,
  top_costly_meetings jsonb,         -- top 5 most expensive
  generated_at timestamptz default now()
);

-- RLS policies
alter table users enable row level security;
alter table meetings enable row level security;
alter table ratings enable row level security;

create policy "Users see own data" on users
  for all using (auth.uid() = id);

create policy "Users see own meetings" on meetings
  for all using (auth.uid() = user_id);

create policy "Users see own ratings" on ratings
  for all using (auth.uid() = user_id);

-- Team members can see team meetings (for team plan)
create policy "Team members see team meetings" on meetings
  for select using (
    user_id in (
      select id from users where team_id = (
        select team_id from users where id = auth.uid()
      )
    )
  );
```

---

## CLAUDE.md — paste this into your project

```markdown
# MeetingROI

## Project overview
SaaS that connects to Google Calendar, calculates real dollar cost of every
meeting, collects post-meeting usefulness ratings, and generates weekly
cost/value reports. Viral hook: "Your meetings cost $47K last month."

## Tech stack
- Next.js 15 (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- Supabase (Auth with Google OAuth, Postgres DB)
- Google Calendar API v3 (read-only, calendar.readonly scope)
- Stripe (subscriptions: Free / Team $5/seat / Company $12/seat)
- Resend (weekly report emails + rating poll emails)
- Deploy: Vercel

## Database
See supabase/migrations/ for full schema.
Key tables: users, teams, meetings, ratings, weekly_reports.
All tables have RLS policies. Team members can see each other's meetings.

## Key flows
1. User signs in with Google → Supabase Auth stores OAuth tokens
2. On login + every 6 hours: sync Google Calendar events → meetings table
3. After each meeting ends: send rating email/Slack with 1-click score buttons
4. Dashboard shows: total cost, avg rating, "could be email" %, trends
5. Every Monday 8am: generate weekly_report, email to user/team

## Cost calculation
meeting_cost = (duration_minutes / 60) * attendee_count * avg_hourly_rate
- If attendee is a team member with known salary: use their rate
- If attendee is external/unknown: use team's default_hourly_rate
- Default hourly rate: $75/hr (user-configurable)

## API routes
- GET  /api/auth/callback/google  — OAuth callback, store tokens
- POST /api/sync                  — pull calendar events, calculate costs
- GET  /api/meetings              — list meetings with costs + ratings
- POST /api/rate/[meetingId]      — submit rating (1-5 + could_be_email)
- GET  /api/report/weekly         — generate current week stats
- GET  /api/report/trends         — historical week-over-week data
- POST /api/webhooks/stripe       — subscription lifecycle

## File structure
src/
  app/
    (auth)/login/page.tsx
    (dashboard)/
      page.tsx              — main dashboard with cost charts
      meetings/page.tsx     — meeting list with ratings
      settings/page.tsx     — salary, team, billing
      report/page.tsx       — weekly report view
    (marketing)/
      page.tsx              — landing page
      pricing/page.tsx
    api/
      sync/route.ts
      rate/[meetingId]/route.ts
      report/weekly/route.ts
      webhooks/stripe/route.ts
  components/
    ui/                     — shadcn
    meeting-card.tsx
    cost-chart.tsx
    rating-buttons.tsx
    weekly-summary.tsx
  lib/
    supabase/client.ts
    supabase/server.ts
    google-calendar.ts      — Calendar API wrapper
    cost-calculator.ts      — meeting cost math
    stripe.ts
    resend.ts

## Code conventions
- Server components by default, 'use client' only for interactivity
- Zod for all input validation
- All monetary values stored as numeric, displayed with Intl.NumberFormat
- Dates always in UTC, displayed in user's timezone
- Loading skeletons on every async page

## Current phase
Phase 1: MVP (Week 1) — sync + cost calc + dashboard + ratings
```

---

## Claude Code setup — step by step

### 1. Create the project

```bash
# Create project directory
mkdir meetingroi && cd meetingroi
git init

# Scaffold Next.js
npx create-next-app@latest . \
  --typescript --tailwind --eslint --app --src-dir \
  --import-alias "@/*"

# Core dependencies
npm install @supabase/supabase-js @supabase/ssr \
  googleapis stripe resend zod \
  @tanstack/react-query recharts date-fns

# UI
npx shadcn-ui@latest init
npx shadcn-ui@latest add button card badge input label \
  select separator tabs dialog dropdown-menu avatar \
  tooltip progress skeleton

# Copy the CLAUDE.md above into .claude/CLAUDE.md
mkdir -p .claude
# (paste the CLAUDE.md content)
```

### 2. Set up external services

```bash
# --- Supabase ---
# 1. Go to supabase.com, create free project
# 2. Get: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
# 3. Enable Google Auth provider in Supabase dashboard
#    (paste Google OAuth client ID + secret)

# --- Google Cloud ---
# 1. Go to console.cloud.google.com
# 2. Create project "MeetingROI"
# 3. Enable Google Calendar API
# 4. Create OAuth 2.0 credentials (Web application)
#    - Redirect URI: http://localhost:3000/api/auth/callback/google
#    - AND: https://yourdomain.vercel.app/api/auth/callback/google
# 5. Get: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
# 6. Scopes needed: calendar.readonly, userinfo.email, userinfo.profile

# --- Stripe ---
# 1. Create Stripe account (free)
# 2. Create 2 products: "Team" ($5/seat/mo), "Company" ($12/seat/mo)
# 3. Get: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET

# --- Resend ---
# 1. Create Resend account (free, 100 emails/day)
# 2. Get: RESEND_API_KEY

# --- .env.local ---
cat > .env.local << 'EOF'
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxx
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx
RESEND_API_KEY=re_xxxxx
NEXT_PUBLIC_APP_URL=http://localhost:3000
EOF
```

### 3. Configure MCP servers in Claude Code

```bash
# Install Claude Code globally
npm install -g @anthropic-ai/claude-code

# Add MCP servers for your workflow:

# GitHub — PR management, issue tracking
claude mcp add github \
  --transport stdio \
  --command npx \
  --args "-y @modelcontextprotocol/server-github" \
  --env GITHUB_PERSONAL_ACCESS_TOKEN=ghp_your_token

# Supabase Postgres — query/inspect DB during development
claude mcp add postgres \
  --transport stdio \
  --command npx \
  --args "-y @modelcontextprotocol/server-postgres" \
  --env DATABASE_URL="postgresql://postgres:password@db.xxxxx.supabase.co:5432/postgres"

# Playwright — automated testing
claude mcp add playwright \
  --transport stdio \
  --command npx \
  --args "-y @playwright/mcp-server"
```

### 4. Custom slash commands

Create `.claude/commands/` directory:

**`.claude/commands/build-feature.md`**
```
Build the feature described in the argument:
1. Read CLAUDE.md for project context and conventions
2. Plan: what DB changes, API routes, and UI components are needed?
3. Implement database migrations first (if needed)
4. Build API routes with Zod validation
5. Build UI components with loading states
6. Add basic Playwright test
7. Verify everything compiles: npm run build
```

**`.claude/commands/weekly-report.md`**
```
Build the weekly report generation system:
1. Query all meetings from the past 7 days for the user/team
2. Calculate: total meetings, total hours, total cost, avg rating
3. Find % of meetings rated 1-2 (unnecessary)
4. Find "could have been an email" count
5. Rank top 5 most expensive meetings
6. Generate HTML email template with Resend
7. Store snapshot in weekly_reports table
```

---

## Build sequence — what to tell Claude Code

### Day 1: Foundation + Calendar sync

Open Claude Code in the project directory and run these prompts in order:

```
Prompt 1:
"Read CLAUDE.md. Set up the Supabase schema with all tables from the
database design. Create migration files in supabase/migrations/.
Include RLS policies for multi-tenant access."

Prompt 2:
"Build the Google OAuth flow. User clicks 'Connect Google Calendar',
gets redirected to Google consent screen with calendar.readonly scope,
callback stores access_token and refresh_token in the users table.
Use Supabase Auth's signInWithOAuth for the initial login, then
separately request calendar scope."

Prompt 3:
"Build the calendar sync function in lib/google-calendar.ts.
It should:
- Use googleapis npm package
- Fetch events from the past 30 days and next 7 days
- Extract: title, start/end time, attendee count, attendee emails,
  organizer, whether it's recurring
- Calculate estimated_cost per meeting using the user's hourly_rate
- Upsert into the meetings table (avoid duplicates via google_event_id)
- Handle token refresh automatically"

Prompt 4:
"Build the main dashboard page at (dashboard)/page.tsx showing:
- Big number cards: Total meetings this week, Total cost, Avg rating,
  Hours in meetings
- A bar chart (recharts) showing daily meeting cost for the past 4 weeks
- A list of today's upcoming meetings with estimated cost
- Use loading skeletons while data fetches
- Make it look great with shadcn/ui"
```

### Day 2: Rating system

```
Prompt 5:
"Build the meeting rating system:
- After a meeting's end_time passes, it becomes 'ratable'
- On the meetings list page, show a row of 5 buttons (1-5 stars)
  and a 'could this have been an email?' toggle
- POST /api/rate/[meetingId] saves the rating
- Also build an email-based rating flow: after each meeting ends,
  Resend sends an email with 5 clickable links like:
  /api/rate/[meetingId]?score=1&token=xxx
  /api/rate/[meetingId]?score=5&token=xxx
  Each link auto-submits the rating (no login required, token-based)
- Show average rating on each meeting card in the dashboard"

Prompt 6:
"Build the 'meeting detail' view at meetings/[id]/page.tsx:
- Meeting title, time, duration, attendees
- Cost breakdown: show the math (45 min × 6 people × $75/hr = $337.50)
- Rating from each team member (if team plan)
- 'Recurring meeting cost': if recurring, show 'This meeting costs
  $1,350/month ($16,200/year)' — the annualized number is the shocker"
```

### Day 3: Weekly report + Stripe + Landing page

```
Prompt 7:
"Build the weekly report system:
- Vercel cron job (vercel.json) that runs every Monday at 8am UTC
- Queries all meetings + ratings from the past week
- Calculates all stats and stores in weekly_reports table
- Generates a beautiful HTML email using Resend with:
  - 'Your team spent $X on meetings this week' as the headline
  - Total meetings, hours, cost
  - % rated unnecessary, # that could have been emails
  - Top 3 most expensive meetings
  - Week-over-week trend arrow (up/down)
  - CTA: 'View full report' linking to the dashboard
- Send to user (free plan) or all team members (team plan)"

Prompt 8:
"Integrate Stripe subscriptions:
- Pricing page with Free/Team/Company cards
- Stripe Checkout session for Team and Company plans
- Webhook handler for: checkout.session.completed,
  customer.subscription.updated, customer.subscription.deleted
- Gate features: free = 1 calendar, team = unlimited + team dashboard,
  company = SSO + department views
- Show current plan in settings page with 'Manage Billing' link
  to Stripe Customer Portal"

Prompt 9:
"Build a conversion-optimized landing page at (marketing)/page.tsx:
- Hero: 'Your meetings have a price tag. Do you know what it is?'
- Animated counter showing a meeting cost ticking up in real-time
- 3 feature sections: Calculate, Rate, Report
- Social proof section (placeholder for testimonials)
- Pricing cards
- CTA: 'Connect Google Calendar — Free'
- Make it visually striking, not generic. Use the frontend-design skill."
```

### Day 4-5: Polish + Ship

```
Prompt 10:
"Add Slack integration for Team plan:
- User adds Slack webhook URL in settings
- After each meeting: post cost + rating buttons to a Slack channel
- Weekly report also posts to Slack
- Use Slack Block Kit for rich formatting"

Prompt 11:
"SEO and meta:
- Add OpenGraph images (auto-generated with meeting cost stats)
- Meta tags on every page
- Create 3 blog post stubs:
  1. 'The True Cost of Meetings: A Calculator for Your Team'
  2. 'How to Cut 30% of Your Meetings Without Missing Anything'
  3. 'Meeting ROI: The Metric Your Company Isn't Tracking'
- robots.txt, sitemap.xml"

Prompt 12:
"Final hardening:
- Rate limiting on all API routes (upstash/ratelimit or simple in-memory)
- Input validation with Zod on every endpoint
- Error boundaries on every page
- 404 and 500 pages
- CSRF protection on rating endpoints
- Run: npm run build — fix any errors
- Deploy to Vercel"
```

---

## The viral mechanics

This product has 3 built-in viral loops:

1. **The screenshot loop**: "Your team spent $47,000 on meetings last month" is inherently shareable. Managers will screenshot the weekly report and post it on LinkedIn/Slack.

2. **The team expansion loop**: One person connects their calendar → sees their personal cost → invites their team so they can see the team-wide picture. Free → Team conversion.

3. **The cross-company loop**: When someone gets a meeting cost email that shows "This 6-person, 90-minute meeting cost $675," attendees from OTHER companies see the cost and want the tool for their team.

---

## Marketing playbook (free)

### Week 1 launch
- Post to r/productivity, r/startups, r/SaaS, r/Entrepreneur
  - Title: "I built a tool that shows the real dollar cost of every meeting on your calendar. My team spent $52K last month."
  - Include screenshot of the dashboard
- Post to Indie Hackers with build story
- Submit to Product Hunt

### Ongoing
- Weekly LinkedIn post: anonymized "Meeting of the Week" stats
  - "A 12-person weekly sync that nobody rated above 2/5. Annual cost: $93,600."
- SEO blog posts targeting "meeting cost calculator", "are meetings productive",
  "how to reduce meeting time"
- Twitter/X build-in-public with MRR updates

---

## Revenue milestones

| Milestone   | When    | How                                           |
|-------------|---------|-----------------------------------------------|
| $0 → $100   | Week 2  | 20 free users, 4 convert to Team ($5 × 4)    |
| $100 → $500 | Month 2 | Reddit + PH launch, 10 teams of ~10 seats     |
| $500 → $1K  | Month 3 | SEO traffic + word of mouth from weekly reports|
| $1K → $5K   | Month 6 | Company tier sales, Slack marketplace listing  |

---

## Start right now

```bash
cd meetingroi
claude

# Then type:
> Read CLAUDE.md and build the complete Supabase migration with all
> tables, RLS policies, and indexes. Then scaffold the Google OAuth
> sign-in flow with calendar.readonly scope.
```

That's it. You're building.