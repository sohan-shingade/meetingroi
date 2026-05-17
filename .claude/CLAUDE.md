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