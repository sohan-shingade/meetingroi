import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

const mono = { fontFamily: "var(--font-mono)" };

function TierBadge({ tier }: { tier: "FREE" | "TEAM" | "COMPANY" }) {
  const styles = {
    FREE: "border-[#34d399]/30 text-[#34d399] bg-[#34d399]/5",
    TEAM: "border-blue-400/30 text-blue-400 bg-blue-400/5",
    COMPANY: "border-purple-400/30 text-purple-400 bg-purple-400/5",
  };
  return (
    <span
      className={`border ${styles[tier]} text-[10px] px-2 py-0.5`}
      style={mono}
    >
      {tier}
    </span>
  );
}

function Divider() {
  return (
    <div
      className="text-[#1e1e3a] text-[10px] select-none overflow-hidden"
      style={mono}
    >
      {"\u2500".repeat(80)}
    </div>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm text-[#8a8aa0] leading-relaxed flex items-start gap-3">
      <span className="text-[#5a5a72] shrink-0" style={mono}>
        +
      </span>
      <span>{children}</span>
    </p>
  );
}

interface SectionProps {
  number: string;
  title: string;
  tiers?: ("FREE" | "TEAM" | "COMPANY")[];
  children: React.ReactNode;
}

function Section({ number, title, tiers, children }: SectionProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 flex-wrap">
        <span className="text-[#34d399] text-sm" style={mono}>
          {number}
        </span>
        <h2 className="text-xl font-semibold tracking-wide" style={mono}>
          {title}
        </h2>
        {tiers?.map((tier) => (
          <TierBadge key={tier} tier={tier} />
        ))}
      </div>
      <div className="space-y-3 pl-10">{children}</div>
      <Divider />
    </div>
  );
}

const meetingTypes = [
  { icon: ">>", name: "Standup", desc: "daily recurring, short duration" },
  { icon: "::", name: "1:1", desc: "exactly 2 people, recurring" },
  { icon: "##", name: "All-Hands", desc: "large group, company-wide" },
  { icon: "[]", name: "Planning", desc: "sprint planning, backlog grooming" },
  { icon: "<>", name: "Retrospective", desc: "retros, postmortems" },
  { icon: "--", name: "Status Update", desc: "weekly syncs, check-ins" },
  { icon: "@@", name: "External", desc: "attendees from outside your domain" },
  { icon: "??", name: "Interview", desc: "candidate conversations" },
  { icon: "!!", name: "Training", desc: "workshops, onboarding" },
  { icon: "~~", name: "Social", desc: "team events, happy hours" },
  { icon: "**", name: "Ad Hoc", desc: "one-off, non-recurring" },
  { icon: "..", name: "Unclassified", desc: "everything else" },
];

const tips = [
  "Set your hourly rate to your fully-loaded cost (salary + benefits + overhead \u00f7 2080 hours) for the most accurate numbers.",
  "Run setup again from Settings to change calendars, filters, and start date. It wipes old data for a clean start.",
  "Use the \u2018could be email\u2019 flag aggressively \u2014 the data compounds over time and makes a powerful case for cutting meetings.",
  "Share your weekly report link with your VP. The numbers speak for themselves.",
  "Dismiss lunch blocks, focus time, and personal events so they don\u2019t skew your costs.",
  "Check the Recurring Scorecard monthly. Catch declining meetings before they waste another quarter.",
  "If your fragmentation score is above 60%, your calendar is too chopped up. Consolidate meetings into fewer, longer blocks.",
];

export default function HowItWorksPage() {
  return (
    <div className="py-32 px-6">
      <div className="max-w-3xl mx-auto space-y-16">
        {/* Header */}
        <div>
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4"
            style={mono}
          >
            Complete Guide
          </p>
          <h1 className="text-4xl lg:text-5xl font-bold leading-tight">
            EVERYTHING MEETINGROI
            <br />
            <span className="text-[#34d399]">CAN DO</span>
          </h1>
          <p className="mt-6 text-lg text-[#6a6a8a] max-w-xl leading-relaxed">
            A complete guide to tracking, rating, and optimizing your meeting
            spend.
          </p>
          <div
            className="mt-8 text-[#1e1e3a] text-[10px] select-none overflow-hidden"
            style={mono}
          >
            {"\u2550".repeat(80)}
          </div>
        </div>

        {/* Section 01 */}
        <Section number="01" title="CONNECT YOUR CALENDAR" tiers={["FREE"]}>
          <Bullet>
            Connect Google Calendar with one click. Read-only &mdash; we never
            create, edit, or delete events.
          </Bullet>
          <Bullet>
            Choose which calendars to sync. Filter by attendee count, skip
            all-day events, exclude personal blocks.
          </Bullet>
          <Bullet>
            Set how far back to pull: today, past week, past month, or past 3
            months.
          </Bullet>
        </Section>

        {/* Section 02 */}
        <Section
          number="02"
          title="AUTOMATIC MEETING CLASSIFICATION"
          tiers={["FREE"]}
        >
          <Bullet>
            Every meeting is auto-tagged with a type based on title, attendees,
            and recurrence.
          </Bullet>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
            {meetingTypes.map((type) => (
              <div
                key={type.name}
                className="flex items-center gap-3 border border-[#1e1e3a] px-4 py-3"
              >
                <span
                  className="text-[#34d399] text-sm shrink-0 w-6"
                  style={mono}
                >
                  {type.icon}
                </span>
                <div>
                  <span className="text-sm font-medium">{type.name}</span>
                  <p className="text-xs text-[#5a5a72]">{type.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Section 03 */}
        <Section number="03" title="COST CALCULATION" tiers={["FREE"]}>
          <Bullet>
            Every meeting gets a dollar cost: duration &times; attendees &times;
            hourly rate.
          </Bullet>
          <div className="border border-[#1e1e3a] px-4 py-3 mt-2">
            <p className="text-sm text-[#34d399]" style={mono}>
              Example: 45 min &times; 6 people &times; $75/hr ={" "}
              <span className="font-bold">$337.50</span>
            </p>
          </div>
          <Bullet>
            Recurring meetings show monthly and yearly projections: $1,350/month,
            $16,200/year.
          </Bullet>
          <Bullet>
            Dismissed meetings and excluded days don&rsquo;t count toward your
            totals.
          </Bullet>
        </Section>

        {/* Section 04 */}
        <Section number="04" title="RATE YOUR MEETINGS" tiers={["TEAM"]}>
          <Bullet>After each meeting, rate it 1-5 stars. One click.</Bullet>
          <Bullet>
            Flag meetings that &ldquo;could have been an email&rdquo; &mdash; we
            track the percentage.
          </Bullet>
          <Bullet>
            Expand for deeper scoring: Did it have an agenda? Action items?
            Start on time? Balanced participation?
          </Bullet>
          <Bullet>
            Your composite Meeting Health Score (A-F grade) combines all factors.
          </Bullet>
          <Bullet>
            Rate from email links &mdash; no login needed. One-click rating from
            your inbox.
          </Bullet>
        </Section>

        {/* Section 05 */}
        <Section number="05" title="DISMISS & EXCLUDE" tiers={["FREE"]}>
          <Bullet>
            Not every calendar event is a meeting. Click X on any event to
            exclude it from cost calculations.
          </Bullet>
          <Bullet>
            Exclude entire days: holidays, PTO, sick days, conferences. They
            won&rsquo;t count.
          </Bullet>
          <Bullet>
            Set your tracking schedule: choose which days of the week to track.
            Skip weekends by default.
          </Bullet>
          <Bullet>Pause tracking entirely when you need a break.</Bullet>
        </Section>

        {/* Section 06 */}
        <Section
          number="06"
          title="DASHBOARD INTELLIGENCE"
          tiers={["FREE", "TEAM"]}
        >
          <Bullet>
            Your dashboard shows this week&rsquo;s totals: meetings, hours,
            cost, average rating.
          </Bullet>
          <Bullet>
            Daily cost chart shows spending trends over 4 weeks.
          </Bullet>
          <div className="flex items-start gap-3">
            <span className="text-[#5a5a72] shrink-0" style={mono}>
              +
            </span>
            <p className="text-sm text-[#8a8aa0] leading-relaxed">
              Cost-by-type breakdown shows where your money goes: $18K on status
              updates, $12K on planning.{" "}
              <TierBadge tier="TEAM" />
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-[#5a5a72] shrink-0" style={mono}>
              +
            </span>
            <p className="text-sm text-[#8a8aa0] leading-relaxed">
              Meeting load heatmap reveals when your calendar is busiest (day
              &times; hour grid).{" "}
              <TierBadge tier="TEAM" />
            </p>
          </div>
          <Bullet>
            Meeting-free day streaks gamify your focus time.
          </Bullet>
          <div className="flex items-start gap-3">
            <span className="text-[#5a5a72] shrink-0" style={mono}>
              +
            </span>
            <p className="text-sm text-[#8a8aa0] leading-relaxed">
              Focus meter shows your meeting-to-focus-time ratio.{" "}
              <TierBadge tier="TEAM" />
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-[#5a5a72] shrink-0" style={mono}>
              +
            </span>
            <p className="text-sm text-[#8a8aa0] leading-relaxed">
              Wellness indicator flags burnout risk from meeting overload.{" "}
              <TierBadge tier="TEAM" />
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-[#5a5a72] shrink-0" style={mono}>
              +
            </span>
            <p className="text-sm text-[#8a8aa0] leading-relaxed">
              Calendar fragmentation score tells you if your free time is too
              chopped up for deep work.{" "}
              <TierBadge tier="TEAM" />
            </p>
          </div>
        </Section>

        {/* Section 07 */}
        <Section number="07" title="MEETING DETAIL" tiers={["TEAM"]}>
          <Bullet>
            Every meeting has a detail page with full cost breakdown.
          </Bullet>
          <Bullet>
            See recurring cost projections: &ldquo;This meeting costs
            $1,350/month ($16,200/year).&rdquo;
          </Bullet>
          <Bullet>
            Add action items and track them across meetings.
          </Bullet>
          <Bullet>
            Log meeting outcomes: decisions made, value generated. See your true
            ROI.
          </Bullet>
          <div className="flex items-start gap-3">
            <span className="text-[#5a5a72] shrink-0" style={mono}>
              +
            </span>
            <p className="text-sm text-[#8a8aa0] leading-relaxed">
              Generate AI summaries with key decisions and suggested action
              items.{" "}
              <TierBadge tier="COMPANY" />
            </p>
          </div>
        </Section>

        {/* Section 08 */}
        <Section number="08" title="REPORTS" tiers={["TEAM"]}>
          <Bullet>
            Weekly reports generate every Monday and land in your inbox.
          </Bullet>
          <Bullet>
            Each report includes: total cost, hours, average rating, &ldquo;could
            be email&rdquo; percentage, top 5 most expensive meetings.
          </Bullet>
          <div className="flex items-start gap-3">
            <span className="text-[#5a5a72] shrink-0" style={mono}>
              +
            </span>
            <p className="text-sm text-[#8a8aa0] leading-relaxed">
              Monthly deep-dive reports show month-over-month trends, best/worst
              meetings, and savings potential.{" "}
              <TierBadge tier="COMPANY" />
            </p>
          </div>
          <Bullet>
            Generate reports on demand (don&rsquo;t wait for Monday).
          </Bullet>
          <Bullet>
            Share reports via a public link &mdash; send to executives without
            requiring a login.
          </Bullet>
          <Bullet>Export any data as CSV for your own analysis.</Bullet>
        </Section>

        {/* Section 09 */}
        <Section number="09" title="RECURRING SCORECARD" tiers={["TEAM"]}>
          <Bullet>
            Every recurring meeting gets tracked over 8 weeks.
          </Bullet>
          <Bullet>
            See rating trends: improving &uarr;, stable &rarr;, or declining
            &darr;.
          </Bullet>
          <Bullet>
            Catch meetings that are degrading before they waste more money.
          </Bullet>
          <Bullet>
            Sort by cost to find the most expensive recurring meetings.
          </Bullet>
        </Section>

        {/* Section 10 */}
        <Section number="10" title="PATTERN DETECTION" tiers={["COMPANY"]}>
          <Bullet>
            Our engine analyzes your meeting data and surfaces insights
            automatically.
          </Bullet>
          <p
            className="text-sm text-[#6a6a8a] mt-2 mb-1"
            style={mono}
          >
            Patterns detected:
          </p>
          <div className="space-y-2 border-l-2 border-[#1e1e3a] pl-4">
            {[
              "Recurring meetings with declining ratings",
              "Expensive meetings rated poorly",
              "Meetings that >50% of attendees say should be emails",
              "Meeting inflation \u2014 your meeting hours are creeping up",
              "Stale recurring meetings with no end date",
              "Focus time erosion \u2014 deep work blocks shrinking",
              "Meetings without agendas score 40% lower",
            ].map((pattern) => (
              <p
                key={pattern}
                className="text-sm text-[#8a8aa0] flex items-start gap-2"
              >
                <span className="text-purple-400 shrink-0" style={mono}>
                  !
                </span>
                {pattern}
              </p>
            ))}
          </div>
        </Section>

        {/* Section 11 */}
        <Section number="11" title="RECOMMENDATIONS" tiers={["COMPANY"]}>
          <Bullet>
            Dollar-quantified actions you can take right now.
          </Bullet>
          <Bullet>
            Each recommendation has: what to do, which meeting, and how much
            you&rsquo;ll save.
          </Bullet>
          <Bullet>
            Types: Cancel ($X/month), Reduce frequency ($X/month), Convert to
            async ($X/month), Add agenda, Set end date.
          </Bullet>
          <Bullet>
            Total savings potential shown at the top: &ldquo;You could save
            $4,200/month.&rdquo;
          </Bullet>
        </Section>

        {/* Section 12 */}
        <Section number="12" title="TEAM MANAGEMENT" tiers={["TEAM"]}>
          <Bullet>Create a team and invite members by email.</Bullet>
          <Bullet>
            Set hourly rates per department for accurate cost calculations.
          </Bullet>
          <Bullet>
            Define meeting policies: max duration, max attendees, require
            agendas.
          </Bullet>
          <Bullet>Policy violations are flagged on meeting cards.</Bullet>
        </Section>

        {/* Section 13 */}
        <Section number="13" title="MANAGER DASHBOARD" tiers={["COMPANY"]}>
          <Bullet>Dedicated analytics for team owners.</Bullet>
          <Bullet>
            See per-person meeting load with health indicators
            (healthy/watch/overloaded).
          </Bullet>
          <Bullet>
            Cost-per-useful-hour: how efficiently your team converts meeting
            dollars into value.
          </Bullet>
          <Bullet>
            Organizer leaderboard: who creates the best (and worst) meetings.
          </Bullet>
          <Bullet>Team-wide cost-by-type breakdown.</Bullet>
        </Section>

        {/* Section 14 */}
        <Section number="14" title="INTEGRATIONS" tiers={["COMPANY"]}>
          <Bullet>
            Slack: rate meetings and receive reports directly in Slack.
          </Bullet>
          <Bullet>
            Webhooks: get notified when meetings sync, ratings are submitted, or
            reports generate.
          </Bullet>
          <Bullet>
            Public API: pull meeting data into your own tools.
          </Bullet>
          <Bullet>
            Chrome Extension: see live meeting costs in Google Calendar and
            during video calls.
          </Bullet>
          <Bullet>CSV export for any data set.</Bullet>
        </Section>

        {/* Section 15 — Pro Tips */}
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <span className="text-[#34d399] text-sm" style={mono}>
              15
            </span>
            <h2 className="text-xl font-semibold tracking-wide" style={mono}>
              PRO TIPS
            </h2>
          </div>
          <div className="space-y-4 pl-10">
            {tips.map((tip) => (
              <div
                key={tip}
                className="border border-[#1e1e3a] px-4 py-3 flex items-start gap-3"
              >
                <span className="text-[#34d399] text-xs shrink-0 mt-0.5" style={mono}>
                  TIP
                </span>
                <p className="text-sm text-[#8a8aa0] leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
          <Divider />
        </div>

        {/* CTA */}
        <div className="text-center space-y-8 pt-8">
          <h2 className="text-3xl lg:text-4xl font-bold leading-tight">
            Ready to see what your
            <br />
            meetings <span className="text-[#34d399]">really cost?</span>
          </h2>
          <Link href="/login">
            <Button className="bg-[#34d399] hover:bg-[#2bc48a] text-[#0a0a18] font-semibold h-12 px-8 text-base rounded-none mt-4">
              Connect Google Calendar &mdash; Free
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
          <p className="text-xs text-[#5a5a72]" style={mono}>
            No credit card. Read-only access. Setup in 30 seconds.
          </p>
        </div>
      </div>
    </div>
  );
}
