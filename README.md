# MeetingROI

**Your meetings have a price tag.**

MeetingROI syncs with your Google Calendar, calculates the real dollar cost of every meeting based on attendee salaries, collects post-meeting usefulness ratings, and generates weekly ROI reports. Stop guessing whether that recurring standup is worth it -- now you have the numbers.

---

## Key Features

- **Google Calendar sync** with automatic per-meeting cost calculation
- **Post-meeting rating polls** delivered via email for quick 1-click feedback
- **Weekly and monthly ROI reports** with shareable links
- **Meeting pattern detection** and actionable recommendations
- **Team dashboards and manager views** with org-wide cost visibility
- **Recurring meeting audit and scorecard** to surface underperforming meetings
- **Chrome extension** with live cost overlays on Google Meet, Zoom, and Teams

## How It Works

Every meeting has a cost. MeetingROI calculates it with a simple formula:

```
cost = (duration_minutes / 60) x attendees x hourly_rate
```

- If an attendee is a team member with a known salary, their individual rate is used
- If an attendee is external or has no salary on file, the team's default hourly rate applies
- The default rate is $75/hr, configurable per user and per department

A 1-hour meeting with 6 people at $75/hr costs **$450**. Run it weekly and that is **$23,400/year**.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS, shadcn/ui |
| Database | PostgreSQL (Neon serverless) |
| ORM | Drizzle ORM |
| Auth | NextAuth v5 (Google OAuth) |
| Calendar | Google Calendar API v3 |
| Payments | Stripe (subscriptions) |
| Email | Resend |
| Deployment | Vercel |
| Extension | Chrome Extension (Manifest V3) |

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database (or a [Neon](https://neon.tech) serverless instance)
- Google Cloud project with Calendar API enabled
- Stripe account (for billing features)
- Resend account (for email delivery)

### Environment Variables

Create a `.env.local` file in the project root with the following keys:

```
DATABASE_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
NEXTAUTH_SECRET=
NEXTAUTH_URL=
AUTH_SECRET=
AUTH_URL=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
RESEND_API_KEY=
```

### Install and Run

```bash
# Install dependencies
npm install

# Push database schema
npm run db:push

# Start the development server
npm run dev
```

The app will be available at `http://localhost:3000`.

### Database Management

```bash
# Push schema changes to the database
npm run db:push

# Open Drizzle Studio for visual database browsing
npm run db:studio
```

## Chrome Extension

The Chrome extension adds live cost overlays directly into your video calls and calendar. It works on Google Meet, Zoom, and Microsoft Teams.

**What it does:**

- Displays a running cost ticker during active meetings
- Overlays per-event cost badges on Google Calendar
- Shows attendee count and estimated cost before you join

**Install in development mode:**

1. Open `chrome://extensions` in Chrome
2. Enable "Developer mode" in the top right
3. Click "Load unpacked" and select the `chrome-extension/` directory
4. The extension icon will appear in your toolbar

## Project Structure

```
meetingroi/
├── src/
│   ├── app/
│   │   ├── (auth)/              # Login and authentication pages
│   │   ├── (marketing)/         # Landing page, pricing, how-it-works
│   │   ├── dashboard/           # Main app: overview, meetings, reports,
│   │   │   │                    #   analytics, settings, audit, scorecard
│   │   │   ├── admin/           # Admin panel
│   │   │   ├── analytics/       # Cost analytics and trends
│   │   │   ├── audit/           # Recurring meeting audit
│   │   │   ├── manager/         # Manager and team views
│   │   │   ├── meetings/        # Meeting list and detail pages
│   │   │   ├── report/          # Weekly and monthly reports
│   │   │   ├── scorecard/       # Meeting scorecard
│   │   │   └── settings/        # User, team, billing, and API settings
│   │   └── api/
│   │       ├── analytics/       # Benchmarks, heatmaps, patterns, wellness
│   │       ├── meetings/        # Meeting CRUD and reclassification
│   │       ├── rate/            # Post-meeting rating submission
│   │       ├── report/          # Weekly/monthly report generation
│   │       ├── sync/            # Google Calendar sync
│   │       ├── teams/           # Team management and invites
│   │       ├── v1/              # Public API (meetings, analytics, reports)
│   │       └── webhooks/        # Stripe and outgoing webhooks
│   ├── components/              # UI components (cards, charts, badges,
│   │   │                        #   rating stars, heatmaps, scorecards)
│   │   └── ui/                  # shadcn/ui primitives
│   └── lib/                     # Core logic: cost calculator, calendar sync,
│       │                        #   pattern detection, recommendations,
│       │                        #   meeting classifier, Stripe, Resend
│       └── db/                  # Drizzle schema, indexes, connection
├── chrome-extension/            # Manifest V3 Chrome extension
│   ├── content.js               # Meet/Zoom/Teams cost overlay
│   ├── calendar-overlay.js      # Google Calendar cost badges
│   ├── popup.html               # Extension settings popup
│   └── icons/                   # Extension icons
├── docs/                        # GTM plan and internal docs
├── drizzle.config.ts            # Drizzle ORM configuration
├── next.config.ts               # Next.js configuration
└── package.json
```

## Pricing Tiers

| | Free | Team | Company |
|---|---|---|---|
| Price | $0 | $5/seat/month | $12/seat/month |
| Calendar sync | 1 calendar | Unlimited | Unlimited |
| Meeting history | 30 days | Unlimited | Unlimited |
| Reports | Weekly summary | Weekly + monthly | Weekly + monthly + custom |
| Team features | -- | Shared dashboards | Manager views, org analytics |
| Recurring audit | -- | Basic | Full scorecard + recommendations |
| API access | -- | -- | REST API + webhooks |
| SSO | -- | -- | SAML/OIDC |

---

## License

All rights reserved.
