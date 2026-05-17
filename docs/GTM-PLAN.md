# MeetingROI — Go-To-Market Plan

**Last updated:** 2026-03-21
**Status:** Pre-launch

---

## The Core Insight

No tool in the market combines **cost + satisfaction data** to produce **dollar-quantified recommendations**. Flowtrace does cost. Read.ai does engagement. Fellow does notes. MeetingROI is the only tool that says:

> "Your team spent $47K on meetings last month. $18K of that went to meetings your team rated 2/5 or below. Here are the 5 specific meetings to cancel, saving $12K/month."

The product IS the marketing. Every feature makes the cost number more visible, more shareable, and more shocking.

---

## Phase 0: Production Infrastructure (Week 1-2)

### Critical Path: Google OAuth Verification
**Start this FIRST — it takes 2-3 weeks.**

The `calendar.readonly` scope is classified as **sensitive** by Google. Verification requires:
- [ ] Privacy policy page at `/privacy` (public, no auth)
- [ ] Terms of service page at `/terms` (public, no auth)
- [ ] Homepage with clear product description
- [ ] Application description explaining data usage
- [ ] Verified domain via Google Search Console
- [ ] Submit via Google Cloud Console > OAuth consent screen > Publish

### Domain + DNS
- [ ] Register `meetingroi.com` (Namecheap or Cloudflare — ~$12/yr)
- [ ] Point nameservers to Vercel OR add A/CNAME records
- [ ] Verify domain in Google Search Console

### Vercel Deployment
- [ ] Connect GitHub repo to Vercel
- [ ] Set production environment variables:
  ```
  DATABASE_URL=<neon production connection string>
  AUTH_SECRET=<generate with: openssl rand -base64 32>
  AUTH_URL=https://meetingroi.com
  NEXTAUTH_SECRET=<same as AUTH_SECRET>
  NEXTAUTH_URL=https://meetingroi.com
  GOOGLE_CLIENT_ID=<production OAuth client ID>
  GOOGLE_CLIENT_SECRET=<production OAuth client secret>
  STRIPE_SECRET_KEY=<live mode key>
  STRIPE_WEBHOOK_SECRET=<live webhook secret>
  RESEND_API_KEY=<production key>
  ```
- [ ] Configure production branch (`main`)
- [ ] Add custom domain in Vercel dashboard
- [ ] Enable Vercel Analytics (free tier)
- [ ] Set `NODE_OPTIONS=--max-old-space-size=4096` in build settings

### Stripe Production
- [ ] Switch dashboard to Live mode
- [ ] Create products + prices:
  - Team: $5/seat/month (lookup_key: `team`)
  - Company: $12/seat/month (lookup_key: `company`)
- [ ] Create webhook endpoint: `https://meetingroi.com/api/webhooks/stripe`
- [ ] Subscribe to events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`
- [ ] Copy live publishable key, secret key, and webhook secret to Vercel env vars
- [ ] Update `PLANS` priceIds in `src/lib/stripe.ts` with live price IDs

### Resend Email Domain
- [ ] Add `meetingroi.com` domain in Resend dashboard
- [ ] Add DNS records: SPF (TXT), DKIM (TXT), DMARC (TXT)
- [ ] Wait for verification
- [ ] Create production-scoped API key
- [ ] Update `from` addresses in `src/lib/resend.ts` and `src/lib/rating-email.ts`

### Monitoring + Analytics
- [ ] Install PostHog (`npm install posthog-js posthog-node`)
  - Add client-side tracking in root layout
  - Set up funnels: Visit → Sign Up → Onboard → Sync → Rate → Invite Team
  - Free: 1M events + 5K session replays/month
- [ ] Install Sentry (`npx @sentry/wizard@latest -i nextjs`)
  - Catches runtime errors, unhandled exceptions
  - Free: 5K errors/month
- [ ] Set up Vercel Speed Insights (one-click in dashboard)

### SEO Foundations
- [ ] Create `src/app/sitemap.ts` (dynamic sitemap)
- [ ] Create `src/app/robots.ts` (allow all crawlers)
- [ ] Verify metadata on all public pages (title, description, OG tags)
- [ ] Submit sitemap to Google Search Console
- [ ] Add JSON-LD structured data to landing page

---

## Phase 1: Pre-Launch Content (Week 2-4)

### Build: Free Meeting Cost Calculator
**The #1 SEO and lead-gen asset. Build before anything else.**

Create `/calculator` — a public page (no login required):
- Interactive inputs: number of attendees, meeting duration, hourly rate, frequency
- Real-time cost display: per meeting, monthly, yearly
- Shareable results URL: `/calculator?attendees=6&duration=60&rate=75`
- CTA: "Want this automated for every meeting? Sign up free →"
- Same ASCII dark theme as the rest of the site

Target keywords: "meeting cost calculator", "how much do meetings cost", "calculate meeting cost"

### Build: Legal Pages
- [ ] `/privacy` — Privacy policy (use a generator, customize for calendar data)
- [ ] `/terms` — Terms of service
- [ ] Both required for Google OAuth verification AND app store submissions

### Start: LinkedIn Founder Content (3x/week)
Week 2-3 posts (building audience):
- "I calculated what our Monday standup actually costs. $312/week. $16,224/year. For a 15-minute meeting."
- "Your company has meetings that cost more than some employees' salaries. Here's the math."
- Carousel: "The 5 types of meetings that burn the most money" (use classification data)

Week 4 posts (building anticipation):
- "I've been building a tool that puts a dollar amount on every meeting in your calendar. Here's what I've learned."
- "We analyzed our first 1,000 meetings. 38% were rated 'could have been an email.' That's $18K/month."

### Start: Reddit Community Building
- [ ] Create accounts, set up profiles
- [ ] Post in r/productivity, r/startups, r/SaaS, r/projectmanagement
- [ ] 90% value posts (meeting tips, cost formulas, discussion), 10% subtle mentions
- [ ] **Do not link to product for first 2 weeks**

### Prep: Product Hunt Launch
- [ ] Comment on 20+ other launches (build reputation)
- [ ] Prepare launch assets:
  - 3 GIF demos (hourglass animation, dashboard, meeting detail with cost)
  - Tagline: "See the dollar cost of every meeting. Kill the ones that waste money."
  - First comment / maker story
  - Email supporters list (aim for 50+ people to upvote on day 1)
- [ ] Schedule launch for a Tuesday (highest PH traffic day)

---

## Phase 2: Launch (Week 5)

### Day 1: Product Hunt + Chrome Web Store
- [ ] Publish Product Hunt listing at 12:01 AM PT (Pacific Time)
- [ ] Publish Chrome Extension to Chrome Web Store simultaneously (install velocity matters for ranking)
- [ ] Post maker comment with the story
- [ ] Email supporter list
- [ ] Share on LinkedIn, Twitter/X
- [ ] Respond to EVERY comment on Product Hunt

### Day 1-2: Show HN
- [ ] Post: "Show HN: MeetingROI — I calculated the cost of every meeting at my company"
- [ ] Lead with the insight and the data, not the product
- [ ] Share the architecture (Next.js + Drizzle + Neon, ASCII design, etc.)
- [ ] Be transparent about tech stack — HN loves this
- [ ] Respond to every comment for 48 hours

### Day 1: LinkedIn Launch Post
- Personal story format: "I spent 3 months building a tool that puts a price tag on every meeting. Here's why."
- Include 1 screenshot of the dashboard with real numbers
- Tag relevant people (managers, VPs you know)

### Day 1: Email Blast
- [ ] Email everyone who used the free calculator page
- [ ] Subject: "The calculator you used? It's now a full product."

---

## Phase 3: Post-Launch Growth (Month 2-6)

### Content Marketing (1-2 posts/week)
Publish on company blog at `/blog`:

| Month | Topic | Format | Target Keyword |
|-------|-------|--------|---------------|
| 2 | "How much do meetings cost your company" | Long-form guide | meeting cost |
| 2 | "Which meetings should be an email" | List + calculator | meetings that should be emails |
| 2 | "Meeting cost calculator: the formula" | How-to | meeting cost calculator |
| 3 | "We analyzed 10,000 meetings — here's what we found" | Data report | meeting statistics |
| 3 | "How to reduce meeting costs by 30%" | Tactical guide | reduce meeting costs |
| 3 | "The true cost of a recurring standup" | Deep-dive | standup meeting cost |
| 4 | "Meeting culture benchmarks by industry" | Proprietary research | meeting benchmarks |
| 4 | "Meeting audit template for managers" | Template/tool | meeting audit |
| 5 | "Case study: How [Company] saved $12K/month" | Case study | meeting ROI |
| 5 | "The 'could be an email' problem — real data" | Data report | meeting vs email |

### Platform Distribution
- [ ] Submit to **Google Workspace Marketplace** (Week 7-8)
  - Requires: OAuth verification (done), listing (screenshots, descriptions), app review
  - This puts MeetingROI in front of Google Workspace admins who manage tools for entire orgs
- [ ] Submit to **Slack App Directory** (Week 7-8)
  - Requires: Slack app with OAuth, marketplace listing, manual review
  - MeetingROI's Slack integration enables rating via Slack buttons and cost report posting
- [ ] Submit to **Chrome Web Store** featured section
  - After reaching 100+ users with 4+ star rating

### Viral Loops (built into the product)
These are already live — optimize them:
1. **Weekly report email** — "Your meetings cost $X" → users forward to managers
2. **Rating emails** — sent to attendees after meetings → exposes new users
3. **Shareable report links** — public read-only reports for exec sharing
4. **Chrome extension** — cost badges visible to all Google Calendar users
5. **Calculator page** — organic search traffic → signup CTA

### Publish Proprietary Research (Month 4-5)
- Anonymize and aggregate user data
- Publish: "The State of Meeting Costs 2026" report
- Share on LinkedIn, submit to HN, pitch to tech press
- This becomes an SEO moat no competitor can replicate

---

## Pricing Strategy

### Current Tiers (validated against market)

| | Free | Team ($5/seat/mo) | Company ($12/seat/mo) |
|---|---|---|---|
| Users | 1 | Unlimited | Unlimited |
| Calendars | 1 | Unlimited | Unlimited |
| History | 7 days | 30 days | Unlimited |
| Cost tracking | ✓ | ✓ | ✓ |
| Ratings | — | ✓ | ✓ |
| Weekly reports | — | ✓ | ✓ |
| Team analytics | — | ✓ | ✓ |
| Meeting classification | — | ✓ | ✓ |
| Pattern detection | — | — | ✓ |
| Recommendations | — | — | ✓ |
| Manager dashboard | — | — | ✓ |
| Meeting policies | — | — | ✓ |
| API access | — | — | ✓ |
| SSO/SAML | — | — | ✓ |

### Why $5/seat works
- Undercuts Fellow ($6), Reclaim ($8), Read.ai ($15)
- Low enough for managers to expense without approval
- Land-and-expand: one team adopts → shows results → org expands

---

## Success Metrics

### Launch Week Targets
- 500+ Product Hunt upvotes
- 1,000+ landing page visitors
- 100+ signups
- 50+ Chrome Extension installs

### Month 1 Targets
- 500 registered users
- 50 active teams
- 10 paid conversions
- 5 Chrome Web Store reviews

### Month 3 Targets
- 2,000 registered users
- 200 active teams
- 50 paid seats
- $250 MRR
- 3 published blog posts ranking on page 1
- Listed in Google Workspace Marketplace

### Month 6 Targets
- 10,000 registered users
- 1,000 active teams
- 300 paid seats
- $1,500 MRR
- Published proprietary research report
- 10+ content pieces driving organic traffic

---

## Budget: $0-100/month

| Item | Cost |
|------|------|
| Domain | $12/yr ($1/mo) |
| Vercel Pro (if needed) | $20/mo |
| Neon DB (free tier) | $0 |
| Resend (free tier) | $0 |
| PostHog (free tier) | $0 |
| Sentry (free tier) | $0 |
| Chrome Web Store fee | $5 one-time |
| Stripe fees | 2.9% + 30c per txn |
| **Total** | **~$21/mo** |

Everything else is sweat equity: content, community, product iteration.

---

## Where to Start Right Now

### This week (in order):
1. **Submit Google OAuth for production verification** — this is the blocker, takes 2-3 weeks
2. **Build `/privacy` and `/terms` pages** — needed for OAuth verification
3. **Build `/calculator` page** — the free tool that drives organic traffic
4. **Deploy to Vercel** with production env vars
5. **Start LinkedIn posting** — 1st post this week

### Next week:
6. **Configure Stripe live mode** — create products and prices
7. **Set up Resend domain** — verify DNS records
8. **Add PostHog + Sentry** — monitoring from day 1
9. **Set up SEO** — sitemap, robots.ts, Google Search Console
10. **Start Reddit engagement** — join communities, contribute value

### Week 3-4:
11. **Prep Product Hunt listing** — GIFs, tagline, maker story
12. **Build Chrome Extension listing** — screenshots, description
13. **Write 2 blog posts** — ready to publish on launch day
14. **Build supporter list** — aim for 50 people to notify on launch day

### Week 5: LAUNCH
