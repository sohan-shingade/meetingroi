import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings, users, excludedDays } from "@/lib/db/schema";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { MeetingCard } from "@/components/meeting-card";
import { ExcludeDayButton } from "@/components/exclude-day-button";
import { isBefore, format } from "date-fns";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ExportButton } from "@/components/export-button";

async function MeetingsList({ page }: { page: number }) {
  const session = await auth();
  if (!session?.user?.id) return null;

  const pageSize = 50;

  const [[currentUser], userMeetings, userRatings, [{ count: totalCount }]] = await Promise.all([
    db.select({ trackingPaused: users.trackingPaused }).from(users).where(eq(users.id, session.user.id)),
    db.select().from(meetings).where(eq(meetings.userId, session.user.id)).orderBy(desc(meetings.startTime)).limit(pageSize).offset((page - 1) * pageSize),
    db.select().from(ratings).where(eq(ratings.userId, session.user.id)),
    db.select({ count: sql<number>`count(*)` }).from(meetings).where(eq(meetings.userId, session.user.id)),
  ]);

  const totalPages = Math.max(1, Math.ceil(Number(totalCount) / pageSize));

  // Get date range from meetings for excluded days query
  let userExcludedDays: { id: string; date: string; reason: string | null }[] = [];
  if (userMeetings.length > 0) {
    const dates = userMeetings.map((m) => format(m.startTime, "yyyy-MM-dd"));
    const minDate = dates[dates.length - 1];
    const maxDate = dates[0];

    userExcludedDays = await db
      .select({
        id: excludedDays.id,
        date: excludedDays.date,
        reason: excludedDays.reason,
      })
      .from(excludedDays)
      .where(
        and(
          eq(excludedDays.userId, session.user.id),
          gte(excludedDays.date, minDate),
          lte(excludedDays.date, maxDate)
        )
      );
  }

  const excludedMap = new Map(userExcludedDays.map((e) => [e.date, e]));
  const ratingsMap = new Map(userRatings.map((r) => [r.meetingId, r]));
  const now = new Date();

  if (userMeetings.length === 0) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center space-y-4">
        <p className="text-lg font-semibold">No meetings synced yet</p>
        <p className="text-sm text-[#6a6a8a] max-w-md mx-auto">
          Click &quot;Sync Calendar&quot; on the dashboard to pull your Google Calendar events.
          We&apos;ll calculate the cost of each meeting and show them here.
        </p>
        <a
          href="/dashboard"
          className="inline-block px-6 py-2.5 border border-[#34d399] text-[#34d399] text-xs font-bold tracking-wider uppercase rounded-none hover:bg-[#34d399]/10 transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          GO TO DASHBOARD
        </a>
      </div>
    );
  }

  // Group meetings by date
  const groupedMeetings = new Map<string, typeof userMeetings>();
  for (const meeting of userMeetings) {
    const dateKey = format(meeting.startTime, "yyyy-MM-dd");
    if (!groupedMeetings.has(dateKey)) {
      groupedMeetings.set(dateKey, []);
    }
    groupedMeetings.get(dateKey)!.push(meeting);
  }

  const isPaused = currentUser?.trackingPaused === true;

  return (
    <div className="space-y-1">
      {isPaused && (
        <div
          className="border border-red-500/30 bg-red-500/10 px-4 py-3 mb-4"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          <span className="text-red-400 text-xs tracking-widest uppercase">
            TRACKING PAUSED — meetings are not being counted
          </span>
        </div>
      )}

      {Array.from(groupedMeetings.entries()).map(([dateKey, dayMeetings]) => {
        const exclusion = excludedMap.get(dateKey);
        const isExcluded = !!exclusion;
        const displayDate = format(new Date(dateKey + "T12:00:00"), "EEE, MMM d, yyyy");

        return (
          <div key={dateKey}>
            <div className="flex items-center gap-3 py-2 px-1">
              <span
                className="text-xs text-[#5a5a72] tracking-widest uppercase"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {displayDate}
              </span>
              <ExcludeDayButton
                date={dateKey}
                excluded={isExcluded}
                reason={exclusion?.reason}
              />
            </div>
            <div className={`space-y-px ${isExcluded ? "opacity-50" : ""}`}>
              {dayMeetings.map((meeting) => (
                <MeetingCard
                  key={meeting.id}
                  meeting={meeting}
                  rating={ratingsMap.get(meeting.id)}
                  isPast={isBefore(meeting.endTime, now)}
                />
              ))}
            </div>
          </div>
        );
      })}

      <div className="flex items-center justify-between pt-4">
        {page > 1 && (
          <a href={`/dashboard/meetings?page=${page - 1}`} className="text-xs border border-[#1e1e3a] px-4 py-2 text-[#6a6a8a] hover:border-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>
            &larr; PREV
          </a>
        )}
        <span className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
          Page {page} of {totalPages}
        </span>
        {page < totalPages && (
          <a href={`/dashboard/meetings?page=${page + 1}`} className="text-xs border border-[#1e1e3a] px-4 py-2 text-[#6a6a8a] hover:border-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>
            NEXT &rarr;
          </a>
        )}
      </div>
    </div>
  );
}

export default async function MeetingsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Meetings</h1>
          <p className="text-muted-foreground">All your synced meetings with costs and ratings</p>
        </div>
        <ExportButton type="meetings" />
      </div>
      <Suspense
        fallback={
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        }
      >
        <MeetingsList page={page} />
      </Suspense>
    </div>
  );
}
