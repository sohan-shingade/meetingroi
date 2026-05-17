import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings, users, excludedDays } from "@/lib/db/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import {
  startOfWeek,
  endOfWeek,
  subWeeks,
  format,
  startOfDay,
  endOfDay,
  isBefore,
} from "date-fns";
import { Calendar, Clock, DollarSign, Star } from "lucide-react";
import { MetricCard } from "@/components/metric-card";
import { MeetingCard } from "@/components/meeting-card";
import { CostChart } from "@/components/cost-chart";
import { MeetingHeatmap } from "@/components/meeting-heatmap";
import { Skeleton } from "@/components/ui/skeleton";
import { SyncButton } from "./sync-button";
import { StreakDisplay } from "@/components/streak-display";
import { FocusMeter } from "@/components/focus-meter";
import { WellnessIndicator } from "@/components/wellness-indicator";
import { GenerateReportButton } from "@/components/generate-report-button";
import { CostByTypeChart } from "@/components/cost-by-type-chart";
import { PatternAlerts } from "@/components/pattern-alerts";
import { FragmentationScore } from "@/components/fragmentation-score";

async function DashboardContent() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const userRows = await db.select().from(users).where(eq(users.id, session.user.id));
  const currentUser = userRows[0];
  if (!currentUser) return null;

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const fourWeeksAgo = subWeeks(now, 4);

  const [weekMeetings, todayMeetings, userRatings, weekExcludedDays, allRecentMeetings] = await Promise.all([
    db.select().from(meetings).where(and(eq(meetings.userId, session.user.id), gte(meetings.startTime, weekStart), lte(meetings.startTime, weekEnd))).orderBy(desc(meetings.startTime)),
    db.select().from(meetings).where(and(eq(meetings.userId, session.user.id), gte(meetings.startTime, todayStart), lte(meetings.startTime, todayEnd))).orderBy(meetings.startTime),
    db.select().from(ratings).where(eq(ratings.userId, session.user.id)),
    db.select({ date: excludedDays.date }).from(excludedDays).where(and(eq(excludedDays.userId, session.user.id), gte(excludedDays.date, format(weekStart, "yyyy-MM-dd")), lte(excludedDays.date, format(weekEnd, "yyyy-MM-dd")))),
    db.select().from(meetings).where(and(eq(meetings.userId, session.user.id), gte(meetings.startTime, fourWeeksAgo))),
  ]);

  const ratingsMap = new Map(userRatings.map((r) => [r.meetingId, r]));

  const excludedDateSet = new Set(weekExcludedDays.map((e) => e.date));

  // Determine which days of week to track (default: mon-fri)
  const trackingDaysSet = new Set(
    currentUser.trackingDays ?? ["mon", "tue", "wed", "thu", "fri"]
  );

  const isTrackingPaused = currentUser.trackingPaused === true;

  // Exclude dismissed meetings, excluded days, and non-tracking days from metrics
  const activeWeekMeetings = weekMeetings.filter((m) => {
    if (m.dismissed) return false;
    const dateStr = format(m.startTime, "yyyy-MM-dd");
    if (excludedDateSet.has(dateStr)) return false;
    const dayCode = format(m.startTime, "eee").toLowerCase();
    if (!trackingDaysSet.has(dayCode)) return false;
    return true;
  });
  const totalMeetings = activeWeekMeetings.length;
  const totalHours = activeWeekMeetings.reduce((sum, m) => sum + m.durationMinutes, 0) / 60;
  const totalCost = activeWeekMeetings.reduce((sum, m) => sum + parseFloat(m.estimatedCost || "0"), 0);
  const ratedMeetings = activeWeekMeetings.filter((m) => userRatings.find((r) => r.meetingId === m.id));
  const avgRating =
    ratedMeetings.length > 0
      ? ratedMeetings.reduce((sum, m) => {
          const r = userRatings.find((r) => r.meetingId === m.id);
          return sum + (r?.score || 0);
        }, 0) / ratedMeetings.length
      : null;

  const dailyCosts: Record<string, { cost: number; meetings: number }> = {};
  for (const m of allRecentMeetings) {
    if (m.dismissed) continue;
    const day = format(m.startTime, "MMM d");
    if (!dailyCosts[day]) dailyCosts[day] = { cost: 0, meetings: 0 };
    dailyCosts[day].cost += parseFloat(m.estimatedCost || "0");
    dailyCosts[day].meetings += 1;
  }

  const chartData = Object.entries(dailyCosts)
    .map(([date, data]) => ({ date, cost: Math.round(data.cost), meetings: data.meetings }))
    .slice(-28);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-[#5a5a72] mt-1">
            Week of {format(weekStart, "MMM d")} — {format(weekEnd, "MMM d, yyyy")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <GenerateReportButton plan={currentUser.plan || "free"} />
          <SyncButton />
        </div>
      </div>

      {isTrackingPaused && (
        <div
          className="border border-red-500/30 bg-red-500/10 px-4 py-3"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          <span className="text-red-400 text-xs tracking-widest uppercase">
            TRACKING PAUSED — meetings are not being counted
          </span>
        </div>
      )}

      {allRecentMeetings.length === 0 ? (
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center space-y-6">
          <div className="text-4xl" style={{ fontFamily: "var(--font-mono)" }}>$0.00</div>
          <h2 className="text-lg font-semibold">No meetings tracked yet</h2>
          <p className="text-sm text-[#6a6a8a] max-w-md mx-auto">
            Sync your Google Calendar to see the real dollar cost of your meetings.
            We&apos;ll calculate costs automatically based on duration, attendees, and your hourly rate.
          </p>
          <div className="flex items-center justify-center gap-4 pt-2">
            <SyncButton />
          </div>
          <div className="text-[#1e1e3a] text-[10px] select-none" style={{ fontFamily: "var(--font-mono)" }}>{"═".repeat(60)}</div>
          <div className="grid grid-cols-3 gap-8 text-center max-w-lg mx-auto">
            <div>
              <p className="text-2xl font-bold text-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>01</p>
              <p className="text-xs text-[#5a5a72] mt-1">Sync calendar</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>02</p>
              <p className="text-xs text-[#5a5a72] mt-1">See costs</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>03</p>
              <p className="text-xs text-[#5a5a72] mt-1">Rate & optimize</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard title="Meetings" value={totalMeetings.toString()} icon={Calendar} />
            <MetricCard title="Hours" value={totalHours.toFixed(1)} icon={Clock} />
            <MetricCard
              title="Cost"
              value={`$${totalCost.toLocaleString("en-US", { maximumFractionDigits: 0 })}`}
              icon={DollarSign}
              accent
            />
            <MetricCard
              title="Avg Rating"
              value={avgRating ? avgRating.toFixed(1) : "\u2014"}
              subtitle={avgRating ? `${ratedMeetings.length} rated` : "No ratings yet"}
              icon={Star}
            />
          </div>

          <div>
            <h2
              className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Insights
            </h2>
            <PatternAlerts />
          </div>

          <StreakDisplay />

          <FocusMeter />

          <FragmentationScore />

          <WellnessIndicator />

          {chartData.length > 0 && (
            <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
              <h2
                className="text-xs text-[#5a5a72] tracking-widest uppercase mb-6"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                Daily Meeting Costs
              </h2>
              <CostChart data={chartData} />
            </div>
          )}

          <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
            <h2
              className="text-xs text-[#5a5a72] tracking-widest uppercase mb-6"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Cost By Type
            </h2>
            <CostByTypeChart />
          </div>

          <div>
            <h2
              className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Meeting Load
            </h2>
            <MeetingHeatmap />
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2
                className="text-xs text-[#5a5a72] tracking-widest uppercase"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                Today&apos;s Meetings ({todayMeetings.length})
              </h2>
            </div>
            {todayMeetings.length === 0 ? (
              <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center">
                <p className="text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                  No meetings today. Enjoy the focus time.
                </p>
              </div>
            ) : (
              <div className="space-y-px">
                {todayMeetings.map((meeting) => (
                  <MeetingCard
                    key={meeting.id}
                    meeting={meeting}
                    rating={ratingsMap.get(meeting.id)}
                    isPast={isBefore(meeting.endTime, now)}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-8 w-48 bg-[#161630]" />
      <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 bg-[#161630]" />
        ))}
      </div>
      <Skeleton className="h-[340px] bg-[#161630]" />
    </div>
  );
}

export default async function DashboardPage() {
  // Check onboarding OUTSIDE Suspense to avoid redirect-in-Suspense crash
  const session = await auth();
  if (session?.user?.id) {
    const userRows = await db.select().from(users).where(eq(users.id, session.user.id));
    const currentUser = userRows[0];
    if (currentUser && !currentUser.onboardingComplete) {
      redirect("/dashboard/onboarding");
    }
  }

  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
