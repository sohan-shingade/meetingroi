"use client";

import Link from "next/link";

const mono = { fontFamily: "var(--font-mono)" };

function Tier({ tier }: { tier: "FREE" | "TEAM" | "COMPANY" }) {
  const s = {
    FREE: "border-[#34d399]/30 text-[#34d399] bg-[#34d399]/5",
    TEAM: "border-blue-400/30 text-blue-400 bg-blue-400/5",
    COMPANY: "border-purple-400/30 text-purple-400 bg-purple-400/5",
  };
  return <span className={`border ${s[tier]} text-[10px] px-1.5 py-0.5`} style={mono}>{tier}</span>;
}

export default function GuidePage() {
  return (
    <div className="max-w-2xl mx-auto space-y-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">How MeetingROI Works</h1>
        <p className="mt-2 text-sm text-[#6a6a8a] leading-relaxed">
          MeetingROI connects to your Google Calendar, calculates the dollar cost of every meeting,
          and helps you figure out which ones are worth your time — and which ones are wasting your money.
        </p>
      </div>

      {/* The basics */}
      <section>
        <h2 className="text-lg font-semibold mb-4">The Basics</h2>
        <div className="space-y-4 text-sm text-[#8a8aa0] leading-relaxed">
          <p>
            When you sign up, you connect your Google Calendar (read-only — we never touch your events).
            We pull your meetings and calculate what each one costs using a simple formula:
          </p>
          <div className="border border-[#1e1e3a] bg-[#0f0f22] px-4 py-3" style={mono}>
            <span className="text-[#34d399]">cost</span> = (duration in minutes ÷ 60) × attendees × your hourly rate
          </div>
          <p>
            A 45-minute meeting with 6 people at $75/hr costs <strong className="text-[#e8e8f0]">$337.50</strong>.
            If that meeting happens every week, it costs <strong className="text-[#e8e8f0]">$17,550 a year</strong>.
            Most people have no idea their calendar costs this much.
          </p>
        </div>
      </section>

      {/* Getting started */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Getting Started</h2>
        <div className="space-y-3 text-sm text-[#8a8aa0] leading-relaxed">
          <p>
            After signing in with Google, the setup wizard walks you through four things:
          </p>
          <ol className="space-y-2 ml-1">
            <li className="flex gap-3"><span className="text-[#34d399] font-semibold shrink-0" style={mono}>1.</span> <span><strong className="text-[#e8e8f0]">Your hourly rate</strong> — use your salary ÷ 2080 hours. If you earn $150K, that's about $72/hr. Add 30% for benefits and overhead to get your true cost (~$94/hr).</span></li>
            <li className="flex gap-3"><span className="text-[#34d399] font-semibold shrink-0" style={mono}>2.</span> <span><strong className="text-[#e8e8f0]">Which calendars</strong> to pull from. Most people just need their primary calendar.</span></li>
            <li className="flex gap-3"><span className="text-[#34d399] font-semibold shrink-0" style={mono}>3.</span> <span><strong className="text-[#e8e8f0]">Filters</strong> — skip all-day events, set minimum attendees to 2 (so solo blocks don't count), and skip events with words like "Lunch" or "Focus Time".</span></li>
            <li className="flex gap-3"><span className="text-[#34d399] font-semibold shrink-0" style={mono}>4.</span> <span><strong className="text-[#e8e8f0]">How far back</strong> to pull — start with the past week to see quick results, or past month for a fuller picture.</span></li>
          </ol>
          <p>
            You can redo this anytime from <Link href="/dashboard/settings" className="text-[#34d399] hover:underline">Settings → Setup & Sync</Link>. It wipes old data and gives you a clean start.
          </p>
        </div>
      </section>

      {/* Meeting types */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Meeting Types</h2>
        <div className="space-y-3 text-sm text-[#8a8aa0] leading-relaxed">
          <p>
            Every meeting is automatically tagged with a type based on its title, how many people are in it,
            and whether it repeats. You'll see these as small badges on each meeting:
          </p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 border border-[#1e1e3a] bg-[#0f0f22] p-4 text-xs">
            {[
              { icon: ">>", name: "Standup", note: "short, daily, recurring" },
              { icon: "::", name: "1:1", note: "exactly 2 people" },
              { icon: "##", name: "All-Hands", note: "large group or company-wide" },
              { icon: "[]", name: "Planning", note: "sprint planning, grooming" },
              { icon: "<>", name: "Retro", note: "retrospectives, postmortems" },
              { icon: "--", name: "Status", note: "weekly syncs, check-ins" },
              { icon: "@@", name: "External", note: "people outside your company" },
              { icon: "??", name: "Interview", note: "candidate conversations" },
              { icon: "!!", name: "Training", note: "workshops, onboarding" },
              { icon: "~~", name: "Social", note: "happy hours, team events" },
              { icon: "**", name: "Ad Hoc", note: "one-off, not recurring" },
            ].map((t) => (
              <div key={t.name} className="flex items-center gap-2 py-1">
                <span className="text-[#34d399] w-5 text-right" style={mono}>{t.icon}</span>
                <span className="text-[#e8e8f0]">{t.name}</span>
                <span className="text-[#5a5a72]">— {t.note}</span>
              </div>
            ))}
          </div>
          <p>
            This matters because your dashboard breaks down cost by type. You might discover
            you're spending $18K/month on status updates that could be Slack messages.
          </p>
        </div>
      </section>

      {/* Rating */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Rating Your Meetings <Tier tier="TEAM" /></h2>
        <div className="space-y-3 text-sm text-[#8a8aa0] leading-relaxed">
          <p>
            After a meeting ends, rate it 1–5 stars. This takes two seconds and it's
            the single most important thing you can do in the app — every insight, pattern,
            and recommendation is built on your ratings.
          </p>
          <p>
            You can also flag a meeting as <strong className="text-[#e8e8f0]">"could have been an email"</strong>.
            After a month of flagging, you'll have hard data showing exactly which recurring meetings
            your team thinks are unnecessary.
          </p>
          <p>
            For deeper scoring, click <strong className="text-[#e8e8f0]">More</strong> below the stars to answer:
            Did it have an agenda? Were action items assigned? Did it start on time? Was participation balanced?
            These feed into a letter grade (A–F) called your Meeting Health Score.
          </p>
        </div>
      </section>

      {/* Cleaning up your data */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Cleaning Up Your Data</h2>
        <div className="space-y-3 text-sm text-[#8a8aa0] leading-relaxed">
          <p>
            Not everything on your calendar is a work meeting. Here's how to keep your numbers accurate:
          </p>
          <ul className="space-y-2">
            <li className="flex gap-3">
              <span className="text-[#34d399] shrink-0" style={mono}>×</span>
              <span><strong className="text-[#e8e8f0]">Dismiss non-meetings</strong> — click the X button on any event (lunch blocks, focus time, personal holds). It grays out and stops counting toward your cost.</span>
            </li>
            <li className="flex gap-3">
              <span className="text-[#34d399] shrink-0" style={mono}>−</span>
              <span><strong className="text-[#e8e8f0]">Exclude entire days</strong> — on the Meetings page, click the minus icon next to any date. Great for holidays, PTO, sick days, or conferences.</span>
            </li>
            <li className="flex gap-3">
              <span className="text-[#34d399] shrink-0" style={mono}>◻</span>
              <span><strong className="text-[#e8e8f0]">Set tracking days</strong> — in Settings → Tracking Schedule, toggle which days of the week count. Weekdays only by default.</span>
            </li>
            <li className="flex gap-3">
              <span className="text-[#34d399] shrink-0" style={mono}>⏸</span>
              <span><strong className="text-[#e8e8f0]">Pause tracking</strong> — going on vacation? Pause everything from Settings. Resume when you're back.</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Dashboard */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Your Dashboard</h2>
        <div className="space-y-3 text-sm text-[#8a8aa0] leading-relaxed">
          <p>
            The dashboard is your home base. At the top you'll see this week's numbers:
            how many meetings, how many hours, total cost, and your average rating.
          </p>
          <p>Below that, you'll find:</p>
          <ul className="space-y-2">
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span><strong className="text-[#e8e8f0]">Daily cost chart</strong> — a 4-week view of your meeting spend per day.</span></li>
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span><strong className="text-[#e8e8f0]">Cost by type</strong> — where your money goes (standups vs. planning vs. status meetings). <Tier tier="TEAM" /></span></li>
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span><strong className="text-[#e8e8f0]">Meeting load heatmap</strong> — a grid showing when your calendar is busiest. <Tier tier="TEAM" /></span></li>
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span><strong className="text-[#e8e8f0]">Streaks</strong> — consecutive meeting-free days. A small thing that makes you want to protect your focus time.</span></li>
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span><strong className="text-[#e8e8f0]">Focus & wellness</strong> — your meeting-to-focus ratio, fragmentation score, and burnout risk. <Tier tier="TEAM" /></span></li>
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span><strong className="text-[#e8e8f0]">Insights</strong> — automatic pattern detection surfaces things like "this recurring meeting's rating has been dropping for 4 weeks." <Tier tier="COMPANY" /></span></li>
          </ul>
        </div>
      </section>

      {/* Reports */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Reports <Tier tier="TEAM" /></h2>
        <div className="space-y-3 text-sm text-[#8a8aa0] leading-relaxed">
          <p>
            Every Monday at 8am, a weekly report is generated and emailed to you. It covers:
            total cost, total hours, average rating, how many meetings "could have been an email,"
            and your five most expensive meetings.
          </p>
          <p>
            Don't want to wait until Monday? Hit <strong className="text-[#e8e8f0]">Generate Report</strong> on the
            Reports page to create one now.
          </p>
          <p>
            You can <strong className="text-[#e8e8f0]">share any report</strong> via a public link — the recipient doesn't
            need an account. This is great for showing your manager the numbers. You can also
            <strong className="text-[#e8e8f0]"> export to CSV</strong> for your own analysis.
          </p>
          <p>
            Company plan users also get <strong className="text-[#e8e8f0]">monthly deep-dive reports</strong> <Tier tier="COMPANY" /> with
            month-over-month trends, best and worst meetings, and savings recommendations.
          </p>
        </div>
      </section>

      {/* Recurring scorecard */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Recurring Scorecard <Tier tier="TEAM" /></h2>
        <div className="space-y-3 text-sm text-[#8a8aa0] leading-relaxed">
          <p>
            The <Link href="/dashboard/scorecard" className="text-[#34d399] hover:underline">Scorecard</Link> tracks
            every recurring meeting's rating over 8 weeks. Each meeting shows a trend arrow:
          </p>
          <div className="flex gap-8 border border-[#1e1e3a] bg-[#0f0f22] px-4 py-3 text-xs">
            <span><span className="text-green-400">↑</span> Improving</span>
            <span><span className="text-yellow-400">→</span> Stable</span>
            <span><span className="text-red-400">↓</span> Declining</span>
            <span><span className="text-[#5a5a72]">●</span> New</span>
          </div>
          <p>
            A declining arrow means the meeting is getting worse over time. That's your signal
            to restructure it, shorten it, or cancel it — before it wastes another month of budget.
          </p>
        </div>
      </section>

      {/* Patterns + recommendations */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Patterns & Recommendations <Tier tier="COMPANY" /></h2>
        <div className="space-y-3 text-sm text-[#8a8aa0] leading-relaxed">
          <p>
            The system watches your data for patterns you might miss:
          </p>
          <ul className="space-y-1.5">
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span>Recurring meetings with ratings that are getting worse over time</span></li>
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span>Expensive meetings that everyone rates poorly</span></li>
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span>Meetings where most people say "this should be an email"</span></li>
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span>Your total meeting time creeping up week after week</span></li>
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span>Recurring meetings that have been running for months with no review</span></li>
          </ul>
          <p>
            Each pattern comes with a dollar amount and a specific recommendation:
            "Cancel Weekly Status Sync — save $2,100/month" or "Move Design Review to biweekly — save $1,050/month."
            See all suggestions on the <Link href="/dashboard/recommendations" className="text-[#34d399] hover:underline">Actions</Link> page.
          </p>
        </div>
      </section>

      {/* Teams */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Teams <Tier tier="TEAM" /></h2>
        <div className="space-y-3 text-sm text-[#8a8aa0] leading-relaxed">
          <p>
            Create a team in <Link href="/dashboard/settings" className="text-[#34d399] hover:underline">Settings</Link> and
            invite members by email. Once you have a team, you can:
          </p>
          <ul className="space-y-1.5">
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span>Set different hourly rates per department (Engineering at $95/hr, Sales at $70/hr)</span></li>
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span>Define meeting policies — max duration, max attendees, require agendas</span></li>
            <li className="flex gap-3"><span className="text-[#34d399] shrink-0" style={mono}>→</span> <span>See benchmarks comparing cost across departments</span></li>
          </ul>
          <p>
            Team owners on the Company plan also get a
            <Link href="/dashboard/manager" className="text-[#34d399] hover:underline"> Manager Dashboard</Link> <Tier tier="COMPANY" /> showing
            per-person meeting load, who's overloaded, who creates the best meetings,
            and a cost-per-useful-hour metric for the whole team.
          </p>
        </div>
      </section>

      {/* Integrations */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Integrations <Tier tier="COMPANY" /></h2>
        <div className="space-y-3 text-sm text-[#8a8aa0] leading-relaxed">
          <p>
            <strong className="text-[#e8e8f0]">Chrome Extension</strong> — shows meeting costs directly in Google Calendar
            and a live cost ticker during video calls on Meet, Zoom, and Teams.
          </p>
          <p>
            <strong className="text-[#e8e8f0]">Webhooks</strong> — get notified when meetings sync, ratings are submitted,
            or reports generate. Connect to Zapier, Make, or your own systems.
          </p>
          <p>
            <strong className="text-[#e8e8f0]">Public API</strong> — pull your meeting data into BI tools. Three endpoints:
            meetings, reports, and analytics. Authenticate with an API key from Settings.
          </p>
          <p>
            <strong className="text-[#e8e8f0]">CSV Export</strong> — download meeting data or reports from the Meetings and Reports pages.
          </p>
        </div>
      </section>

      {/* Tips */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Tips</h2>
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-5 space-y-3 text-sm text-[#8a8aa0] leading-relaxed">
          <p><strong className="text-[#e8e8f0]">Rate everything.</strong> Even a quick 1-star click makes the patterns and recommendations dramatically better. Quantity matters more than precision.</p>
          <p><strong className="text-[#e8e8f0]">Use the "could be email" flag aggressively.</strong> After a month, you'll have a percentage you can share with leadership. Numbers are harder to argue with than opinions.</p>
          <p><strong className="text-[#e8e8f0]">Check the Scorecard monthly.</strong> One declining recurring meeting caught early saves thousands per year.</p>
          <p><strong className="text-[#e8e8f0]">Share your weekly report.</strong> Click Share → send the link to your manager. They don't need an account to see the numbers.</p>
          <p><strong className="text-[#e8e8f0]">Dismiss noise immediately.</strong> Focus blocks, lunch holds, personal events — dismiss them on day one so they never skew your data.</p>
          <p><strong className="text-[#e8e8f0]">Set your real hourly rate.</strong> Most people use their base salary, but the true cost includes benefits and overhead. Multiply by 1.3 for a more honest number.</p>
        </div>
      </section>

      {/* Quick nav */}
      <section>
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-3" style={mono}>QUICK LINKS</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { href: "/dashboard", label: "Dashboard" },
            { href: "/dashboard/meetings", label: "Meetings" },
            { href: "/dashboard/report", label: "Reports" },
            { href: "/dashboard/scorecard", label: "Scorecard" },
            { href: "/dashboard/analytics", label: "Analytics" },
            { href: "/dashboard/audit", label: "Audit" },
            { href: "/dashboard/recommendations", label: "Actions" },
            { href: "/dashboard/manager", label: "Manager" },
            { href: "/dashboard/settings", label: "Settings" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-xs text-[#6a6a8a] border border-[#1e1e3a] px-3 py-2 hover:border-[#34d399] hover:text-[#34d399] transition-colors text-center"
              style={mono}
            >
              {link.label.toUpperCase()}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
