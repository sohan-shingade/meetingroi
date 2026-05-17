import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { teams, users, meetings } from "@/lib/db/schema";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { startOfMonth, endOfMonth } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";

async function AdminContent() {
  const session = await auth();
  if (!session?.user?.id) return null;

  // Check if user is a team owner
  const ownedTeams = await db
    .select()
    .from(teams)
    .where(eq(teams.ownerId, session.user.id));

  if (ownedTeams.length === 0) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center">
        <p
          className="text-[#5a5a72] text-lg"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Admin access required
        </p>
        <p className="text-[#5a5a72] text-sm mt-2">
          You must be a team owner to access this page.
        </p>
      </div>
    );
  }

  const team = ownedTeams[0];
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  // Get all team members
  const teamMembers = await db
    .select()
    .from(users)
    .where(eq(users.teamId, team.id));

  const memberIds = teamMembers.map((m) => m.id);

  if (memberIds.length === 0) {
    return (
      <div className="space-y-8">
        <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-4">
          {["Total Spend", "Avg / Person", "Total Hours", "Meetings"].map(
            (label) => (
              <div
                key={label}
                className="border border-[#1e1e3a] bg-[#0f0f22] p-6"
              >
                <p
                  className="text-xs text-[#5a5a72] tracking-widest uppercase mb-2"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {label}
                </p>
                <p
                  className="text-3xl font-bold text-[#5a5a72]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {label.includes("Spend") || label.includes("Person")
                    ? "$0"
                    : "0"}
                </p>
              </div>
            )
          )}
        </div>
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center">
          <p
            className="text-[#5a5a72]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            No team members found. Invite members to see analytics.
          </p>
        </div>
      </div>
    );
  }

  // Get all team members' meetings for the current month
  const teamMeetings = await db
    .select()
    .from(meetings)
    .where(
      and(
        sql`${meetings.userId} IN ${memberIds}`,
        gte(meetings.startTime, monthStart),
        lte(meetings.startTime, monthEnd)
      )
    )
    .orderBy(desc(meetings.startTime));

  // Aggregate totals
  const totalSpend = teamMeetings.reduce(
    (sum, m) => sum + parseFloat(m.estimatedCost || "0"),
    0
  );
  const totalHours =
    teamMeetings.reduce((sum, m) => sum + m.durationMinutes, 0) / 60;
  const totalMeetings = teamMeetings.length;
  const avgPerPerson = memberIds.length > 0 ? totalSpend / memberIds.length : 0;

  // Top 10 most expensive meetings
  const topExpensiveMeetings = [...teamMeetings]
    .sort(
      (a, b) =>
        parseFloat(b.estimatedCost || "0") - parseFloat(a.estimatedCost || "0")
    )
    .slice(0, 10)
    .map((m) => ({
      title: m.title || "Untitled",
      cost: parseFloat(m.estimatedCost || "0"),
      attendeeCount: m.attendeeCount,
    }));

  // Per-person breakdown
  const perPersonMap: Record<
    string,
    {
      name: string;
      email: string;
      meetingCount: number;
      totalCost: number;
      totalHours: number;
    }
  > = {};

  for (const member of teamMembers) {
    perPersonMap[member.id] = {
      name: member.name || "Unknown",
      email: member.email,
      meetingCount: 0,
      totalCost: 0,
      totalHours: 0,
    };
  }

  for (const meeting of teamMeetings) {
    const person = perPersonMap[meeting.userId];
    if (person) {
      person.meetingCount += 1;
      person.totalCost += parseFloat(meeting.estimatedCost || "0");
      person.totalHours += meeting.durationMinutes / 60;
    }
  }

  const perPersonBreakdown = Object.values(perPersonMap).sort(
    (a, b) => b.totalCost - a.totalCost
  );

  return (
    <div className="space-y-8">
      {/* Metric cards */}
      <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-2"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Total Spend
          </p>
          <p
            className="text-3xl font-bold text-[#34d399]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {formatCurrency(totalSpend)}
          </p>
        </div>
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-2"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Avg / Person
          </p>
          <p
            className="text-3xl font-bold text-[#34d399]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {formatCurrency(avgPerPerson)}
          </p>
        </div>
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-2"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Total Hours
          </p>
          <p
            className="text-3xl font-bold text-white"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {totalHours.toFixed(1)}
          </p>
        </div>
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-2"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Meetings
          </p>
          <p
            className="text-3xl font-bold text-white"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {totalMeetings}
          </p>
        </div>
      </div>

      {/* Top Expensive Meetings */}
      {topExpensiveMeetings.length > 0 && (
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-5"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Top Expensive Meetings
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#1e1e3a]">
                  <th
                    className="text-left py-2 text-[#5a5a72] font-normal text-xs tracking-wider"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    MEETING
                  </th>
                  <th
                    className="text-right py-2 text-[#5a5a72] font-normal text-xs tracking-wider"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    ATTENDEES
                  </th>
                  <th
                    className="text-right py-2 text-[#5a5a72] font-normal text-xs tracking-wider"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    COST
                  </th>
                </tr>
              </thead>
              <tbody>
                {topExpensiveMeetings.map((m, i) => (
                  <tr
                    key={i}
                    className="border-b border-[#1e1e3a] last:border-0"
                  >
                    <td className="py-3 text-[#e0e0e0]">{m.title}</td>
                    <td
                      className="py-3 text-right text-[#6a6a8a]"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {m.attendeeCount}
                    </td>
                    <td
                      className="py-3 text-right text-[#34d399] font-semibold"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {formatCurrency(m.cost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Per-Person Breakdown */}
      {perPersonBreakdown.length > 0 && (
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-5"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Per-Person Breakdown
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#1e1e3a]">
                  <th
                    className="text-left py-2 text-[#5a5a72] font-normal text-xs tracking-wider"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    NAME
                  </th>
                  <th
                    className="text-right py-2 text-[#5a5a72] font-normal text-xs tracking-wider"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    MEETINGS
                  </th>
                  <th
                    className="text-right py-2 text-[#5a5a72] font-normal text-xs tracking-wider"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    COST
                  </th>
                  <th
                    className="text-right py-2 text-[#5a5a72] font-normal text-xs tracking-wider"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    HOURS
                  </th>
                </tr>
              </thead>
              <tbody>
                {perPersonBreakdown.map((p, i) => (
                  <tr
                    key={i}
                    className="border-b border-[#1e1e3a] last:border-0"
                  >
                    <td className="py-3">
                      <div className="text-[#e0e0e0]">{p.name}</div>
                      <div className="text-xs text-[#5a5a72]">{p.email}</div>
                    </td>
                    <td
                      className="py-3 text-right text-[#6a6a8a]"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {p.meetingCount}
                    </td>
                    <td
                      className="py-3 text-right text-[#34d399] font-semibold"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {formatCurrency(p.totalCost)}
                    </td>
                    <td
                      className="py-3 text-right text-[#6a6a8a]"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {p.totalHours.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 bg-[#161630]" />
        ))}
      </div>
      <Skeleton className="h-64 bg-[#161630]" />
      <Skeleton className="h-64 bg-[#161630]" />
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Team Admin</h1>
        <p className="text-sm text-[#5a5a72] mt-1">
          Org-wide meeting analytics for the current month
        </p>
      </div>
      <Suspense fallback={<AdminSkeleton />}>
        <AdminContent />
      </Suspense>
    </div>
  );
}
