import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings, users, actionItems, meetingOutcomes } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { RatingStars } from "@/components/rating-stars";
import { ActionItemList } from "@/components/action-item-list";
import { MeetingScoreBadge } from "@/components/meeting-score-badge";
import { calculateMeetingScore } from "@/lib/meeting-score";
import {
  calculateMeetingCost,
  calculateRecurringCost,
  formatCostBreakdown,
} from "@/lib/cost-calculator";
import { formatCurrencyPrecise, formatCurrency } from "@/lib/utils";
import { Clock, Users as UsersIcon, DollarSign, Repeat } from "lucide-react";
import { OutcomeForm } from "@/components/outcome-form";
import { AiSummary } from "@/components/ai-summary";
import { MeetingTypeBadge } from "@/components/meeting-type-badge";

export default async function MeetingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;

  const [[meeting], [user], [rating], meetingActionItems, [outcome]] = await Promise.all([
    db.select().from(meetings).where(and(eq(meetings.id, id), eq(meetings.userId, session.user.id))),
    db.select().from(users).where(eq(users.id, session.user.id)),
    db.select().from(ratings).where(and(eq(ratings.meetingId, id), eq(ratings.userId, session.user.id))),
    db.select().from(actionItems).where(and(eq(actionItems.meetingId, id), eq(actionItems.userId, session.user.id))),
    db.select().from(meetingOutcomes).where(and(eq(meetingOutcomes.meetingId, id), eq(meetingOutcomes.userId, session.user.id))),
  ]);

  if (!meeting) notFound();

  const hourlyRate = parseFloat(user?.hourlyRate || "75");
  const cost = calculateMeetingCost(meeting.durationMinutes, meeting.attendeeCount, hourlyRate);
  const breakdown = formatCostBreakdown(meeting.durationMinutes, meeting.attendeeCount, hourlyRate);

  const meetingScore = rating ? calculateMeetingScore(rating) : null;

  const recurring = meeting.isRecurring ? calculateRecurringCost(cost) : null;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl font-bold tracking-tight">
            {meeting.title || "Untitled Meeting"}
          </h1>
          {meeting.isRecurring && (
            <span
              className="text-[10px] text-[#5a5a72] border border-[#1e1e3a] px-1.5 py-0.5"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              RECURRING
            </span>
          )}
          <MeetingTypeBadge type={meeting.meetingType} />
        </div>
        <p className="text-sm text-[#5a5a72]">
          {format(meeting.startTime, "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      <div className="grid gap-px sm:grid-cols-3">
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-5 flex items-center gap-3">
          <Clock className="h-4 w-4 text-[#5a5a72]" />
          <div>
            <p className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>DURATION</p>
            <p className="font-semibold" style={{ fontFamily: "var(--font-mono)" }}>
              {format(meeting.startTime, "HH:mm")} – {format(meeting.endTime, "HH:mm")}
            </p>
            <p className="text-xs text-[#5a5a72]">{meeting.durationMinutes} min</p>
          </div>
        </div>
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-5 flex items-center gap-3">
          <UsersIcon className="h-4 w-4 text-[#5a5a72]" />
          <div>
            <p className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>ATTENDEES</p>
            <p className="font-semibold" style={{ fontFamily: "var(--font-mono)" }}>
              {meeting.attendeeCount} people
            </p>
          </div>
        </div>
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-5 flex items-center gap-3">
          <DollarSign className="h-4 w-4 text-[#34d399]" />
          <div>
            <p className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>COST</p>
            <p className="font-semibold text-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>
              {formatCurrencyPrecise(cost)}
            </p>
          </div>
        </div>
      </div>

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4" style={{ fontFamily: "var(--font-mono)" }}>
          Cost Breakdown
        </p>
        <p className="text-lg" style={{ fontFamily: "var(--font-mono)" }}>{breakdown}</p>

        {recurring && (
          <div className="mt-6 border border-[#34d399]/20 bg-[#34d399]/5 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Repeat className="h-4 w-4 text-[#34d399]" />
              <span className="text-xs text-[#34d399] tracking-widest uppercase" style={{ fontFamily: "var(--font-mono)" }}>
                Recurring Cost
              </span>
            </div>
            <p className="text-3xl font-bold text-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>
              {formatCurrency(recurring.monthly)}/mo
            </p>
            <p className="text-lg text-[#34d399]/60" style={{ fontFamily: "var(--font-mono)" }}>
              {formatCurrency(recurring.yearly)}/yr
            </p>
          </div>
        )}
      </div>

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4" style={{ fontFamily: "var(--font-mono)" }}>
          Meeting Value
        </p>
        <OutcomeForm
          meetingId={meeting.id}
          meetingCost={cost}
          initialOutcome={
            outcome
              ? {
                  decisionsCount: outcome.decisionsCount,
                  estimatedValueGenerated: outcome.estimatedValueGenerated,
                  notes: outcome.notes,
                }
              : null
          }
        />
      </div>

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-[#5a5a72] tracking-widest uppercase" style={{ fontFamily: "var(--font-mono)" }}>
            Your Rating
          </p>
          {meetingScore && (
            <MeetingScoreBadge grade={meetingScore.grade} score={meetingScore.score} />
          )}
        </div>
        <RatingStars
          meetingId={meeting.id}
          currentRating={rating?.score}
          couldBeEmail={rating?.couldBeEmail || false}
          initialFactors={{
            hadAgenda: rating?.hadAgenda ?? false,
            hadActionItems: rating?.hadActionItems ?? false,
            startedOnTime: rating?.startedOnTime ?? false,
            participationBalanced: rating?.participationBalanced ?? false,
          }}
        />
        {rating?.couldBeEmail && (
          <p className="mt-3 text-sm text-amber-400" style={{ fontFamily: "var(--font-mono)" }}>
            You marked this as &quot;could have been an email&quot;
          </p>
        )}
      </div>

      {meeting.attendeeEmails && meeting.attendeeEmails.length > 0 && (
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4" style={{ fontFamily: "var(--font-mono)" }}>
            Attendees
          </p>
          <div className="flex flex-wrap gap-2">
            {meeting.attendeeEmails.map((email) => (
              <span
                key={email}
                className="text-xs text-[#6a6a8a] border border-[#1e1e3a] px-2 py-1"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {email}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4" style={{ fontFamily: "var(--font-mono)" }}>
          Action Items
        </p>
        <ActionItemList
          meetingId={meeting.id}
          initialItems={meetingActionItems.map((item) => ({
            id: item.id,
            text: item.text,
            assigneeEmail: item.assigneeEmail,
            completed: item.completed,
            dueDate: item.dueDate,
            createdAt: item.createdAt.toISOString(),
          }))}
        />
      </div>

      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4" style={{ fontFamily: "var(--font-mono)" }}>
          AI Summary
        </p>
        <AiSummary
          meetingId={meeting.id}
          meetingTitle={meeting.title || "Untitled Meeting"}
          attendeeCount={meeting.attendeeCount}
          durationMinutes={meeting.durationMinutes}
        />
      </div>
    </div>
  );
}
