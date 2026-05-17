import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users, departments, teams, meetingPolicies, webhooks, apiKeys, excludedDays } from "@/lib/db/schema";
import { eq, count } from "drizzle-orm";
import { PLANS } from "@/lib/stripe";
import { SettingsForm } from "./settings-form";
import { DepartmentsForm } from "./departments-form";
import { AnonymousToggle } from "./anonymous-toggle";
import { PoliciesForm } from "./policies-form";
import { WebhooksForm } from "./webhooks-form";
import { ApiKeysForm } from "./api-keys-form";
import { TeamSection } from "./team-section";
import { TrackingSchedule } from "./tracking-schedule";
import Link from "next/link";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  if (!user) return null;

  const currentPlan = user.plan || "free";
  const planInfo = PLANS[currentPlan as keyof typeof PLANS];

  // Query team and members if user has a team
  let team: { id: string; name: string; ownerId: string } | null = null;
  let teamMembers: { id: string; name: string | null; email: string; hourlyRate: string | null }[] = [];

  if (user.teamId) {
    const [teamRow] = await db.select().from(teams).where(eq(teams.id, user.teamId));
    if (teamRow) {
      team = { id: teamRow.id, name: teamRow.name, ownerId: teamRow.ownerId! };
      teamMembers = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          hourlyRate: users.hourlyRate,
        })
        .from(users)
        .where(eq(users.teamId, user.teamId));
    }
  }

  // Query excluded days count for tracking schedule
  const [{ value: excludedCount }] = await db
    .select({ value: count() })
    .from(excludedDays)
    .where(eq(excludedDays.userId, user.id));

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-[#5a5a72] mt-1">Manage your account and preferences</p>
      </div>

      {/* ═══ YOUR SETUP */}
      <div className="pt-4">
        <p className="text-sm font-semibold text-[#34d399] tracking-widest uppercase mb-6" style={{ fontFamily: "var(--font-mono)" }}>
          ═══ YOUR SETUP
        </p>
      </div>

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1" style={{ fontFamily: "var(--font-mono)" }}>
          Hourly Rate
        </p>
        <p className="text-sm text-[#6a6a8a] mb-5">
          Used to calculate meeting costs. Your effective hourly rate (salary / 2080).
        </p>
        <SettingsForm userId={user.id} currentRate={user.hourlyRate || "75"} />
      </div>

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1" style={{ fontFamily: "var(--font-mono)" }}>
          Setup &amp; Sync
        </p>
        <p className="text-sm text-[#6a6a8a] mb-5">
          Re-run the setup wizard to change calendars, filters, and sync preferences.
        </p>
        <div className="space-y-3 mb-5">
          <div className="flex justify-between text-sm">
            <span className="text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>Synced calendars</span>
            <span className="text-[#6a6a8a]" style={{ fontFamily: "var(--font-mono)" }}>
              {user.syncCalendarIds ? `${user.syncCalendarIds.length}` : "All"}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>Min attendees</span>
            <span className="text-[#6a6a8a]" style={{ fontFamily: "var(--font-mono)" }}>
              {user.syncMinAttendees ?? 2}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>Skip all-day</span>
            <span className="text-[#6a6a8a]" style={{ fontFamily: "var(--font-mono)" }}>
              {user.syncSkipAllDay ? "yes" : "no"}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>Skip keywords</span>
            <span className="text-[#6a6a8a]" style={{ fontFamily: "var(--font-mono)" }}>
              {user.syncSkipKeywords && user.syncSkipKeywords.length > 0
                ? user.syncSkipKeywords.join(", ")
                : "none"}
            </span>
          </div>
        </div>
        <Link
          href="/dashboard/onboarding"
          className="border border-[#1e1e3a] text-[#6a6a8a] hover:border-[#34d399] hover:text-[#34d399] rounded-none inline-block px-4 py-2 text-xs transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Redo Setup
        </Link>
      </div>

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1" style={{ fontFamily: "var(--font-mono)" }}>
          Tracking Schedule
        </p>
        <p className="text-sm text-[#6a6a8a] mb-5">
          Control which days are tracked and pause tracking entirely.
        </p>
        <TrackingSchedule
          paused={user.trackingPaused ?? false}
          trackingDays={user.trackingDays ?? null}
          excludedCount={excludedCount}
        />
      </div>

      {/* ═══ TEAM */}
      <div className="pt-4">
        <p className="text-sm font-semibold text-[#34d399] tracking-widest uppercase mb-6" style={{ fontFamily: "var(--font-mono)" }}>
          ═══ TEAM
        </p>
      </div>

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1" style={{ fontFamily: "var(--font-mono)" }}>
          Team
        </p>
        <p className="text-sm text-[#6a6a8a] mb-5">
          {user.teamId ? "Manage your team members and invitations." : "Create a team to collaborate on meeting insights."}
        </p>
        <TeamSection
          team={team}
          members={teamMembers}
          currentUserId={user.id}
        />
      </div>

      {user.teamId && (
        <DepartmentsSection teamId={user.teamId} />
      )}

      {user.teamId && (
        <PoliciesSection teamId={user.teamId} userId={user.id} />
      )}

      {/* ═══ ACCOUNT */}
      <div className="pt-4">
        <p className="text-sm font-semibold text-[#34d399] tracking-widest uppercase mb-6" style={{ fontFamily: "var(--font-mono)" }}>
          ═══ ACCOUNT
        </p>
      </div>

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1" style={{ fontFamily: "var(--font-mono)" }}>
              Current Plan
            </p>
            <p className="text-sm text-[#6a6a8a]">
              {planInfo.name} — ${planInfo.price}/seat/month
            </p>
          </div>
          <span
            className="text-xs border border-[#1e1e3a] px-2 py-1 text-[#34d399]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {planInfo.name.toUpperCase()}
          </span>
        </div>
        <div className="text-[#1e1e3a] text-[10px] select-none mb-5" style={{ fontFamily: "var(--font-mono)" }}>
          {"─".repeat(80)}
        </div>
        <ul className="space-y-2">
          {planInfo.features.map((f) => (
            <li key={f} className="flex items-center gap-3 text-sm text-[#6a6a8a]">
              <span className="text-[#34d399] text-xs" style={{ fontFamily: "var(--font-mono)" }}>+</span>
              {f}
            </li>
          ))}
        </ul>
      </div>

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-5" style={{ fontFamily: "var(--font-mono)" }}>
          Account
        </p>
        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-[#5a5a72]">Email</span>
            <span style={{ fontFamily: "var(--font-mono)" }}>{user.email}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#5a5a72]">Google Calendar</span>
            <span
              className={user.googleAccessToken ? "text-[#34d399]" : "text-red-400"}
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {user.googleAccessToken ? "CONNECTED" : "NOT CONNECTED"}
            </span>
          </div>
        </div>
      </div>

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1" style={{ fontFamily: "var(--font-mono)" }}>
          Privacy
        </p>
        <p className="text-sm text-[#6a6a8a] mb-5">
          Control how your ratings appear to team admins.
        </p>
        <AnonymousToggle
          userId={user.id}
          initialValue={user.isAnonymousRating ?? false}
        />
      </div>

      {/* ═══ INTEGRATIONS */}
      <div className="pt-4">
        <p className="text-sm font-semibold text-[#34d399] tracking-widest uppercase mb-6" style={{ fontFamily: "var(--font-mono)" }}>
          ═══ INTEGRATIONS
        </p>
      </div>

      <WebhooksSection userId={session.user.id} />

      <ApiKeysSection userId={session.user.id} />

      {currentPlan === "company" && (
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1" style={{ fontFamily: "var(--font-mono)" }}>
            Enterprise SSO
          </p>
          <p className="text-sm text-[#6a6a8a] mb-3">
            SAML/SSO single sign-on is available for Company plan customers.
            Contact{" "}
            <a href="mailto:sales@meetingroi.com" className="text-[#34d399] hover:underline" style={{ fontFamily: "var(--font-mono)" }}>
              sales@meetingroi.com
            </a>{" "}
            to configure.
          </p>
        </div>
      )}
    </div>
  );
}

async function DepartmentsSection({ teamId }: { teamId: string }) {
  const depts = await db
    .select()
    .from(departments)
    .where(eq(departments.teamId, teamId));

  const deptData = depts.map((d) => ({
    id: d.id,
    name: d.name,
    hourlyRate: d.hourlyRate,
  }));

  return (
    <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
      <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1" style={{ fontFamily: "var(--font-mono)" }}>
        Departments &amp; Rates
      </p>
      <p className="text-sm text-[#6a6a8a] mb-5">
        Set hourly rates per department for more accurate meeting cost calculations.
      </p>
      <DepartmentsForm teamId={teamId} departments={deptData} />
    </div>
  );
}

async function PoliciesSection({ teamId, userId }: { teamId: string; userId: string }) {
  const [policy] = await db
    .select()
    .from(meetingPolicies)
    .where(eq(meetingPolicies.teamId, teamId));

  const [team] = await db
    .select()
    .from(teams)
    .where(eq(teams.id, teamId));

  const isOwner = team?.ownerId === userId;

  const policyData = policy
    ? {
        maxDurationMinutes: policy.maxDurationMinutes,
        maxAttendees: policy.maxAttendees,
        requireAgenda: policy.requireAgenda,
        recurringReviewDays: policy.recurringReviewDays,
      }
    : null;

  return (
    <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
      <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1" style={{ fontFamily: "var(--font-mono)" }}>
        Meeting Policies
      </p>
      <p className="text-sm text-[#6a6a8a] mb-5">
        Set rules for meetings. Violations will be flagged on meeting cards.
      </p>
      <PoliciesForm policy={policyData} isOwner={isOwner} />
    </div>
  );
}

async function WebhooksSection({ userId }: { userId: string }) {
  const userWebhooks = await db
    .select()
    .from(webhooks)
    .where(eq(webhooks.userId, userId));

  const webhookData = userWebhooks.map((w) => ({
    id: w.id,
    url: w.url,
    events: w.events,
    active: w.active,
    createdAt: w.createdAt.toISOString(),
  }));

  return (
    <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
      <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1" style={{ fontFamily: "var(--font-mono)" }}>
        Webhooks
      </p>
      <p className="text-sm text-[#6a6a8a] mb-5">
        Send real-time notifications to external services when events occur.
      </p>
      <WebhooksForm webhooks={webhookData} />
    </div>
  );
}

async function ApiKeysSection({ userId }: { userId: string }) {
  const userKeys = await db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.userId, userId));

  const keyData = userKeys.map((k) => ({
    id: k.id,
    name: k.name,
    maskedKey: k.key.slice(0, 8) + "...",
    lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
    createdAt: k.createdAt.toISOString(),
  }));

  return (
    <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
      <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1" style={{ fontFamily: "var(--font-mono)" }}>
        API Keys
      </p>
      <p className="text-sm text-[#6a6a8a] mb-5">
        Create API keys to access the MeetingROI public API programmatically.
      </p>
      <ApiKeysForm apiKeys={keyData} />
    </div>
  );
}
