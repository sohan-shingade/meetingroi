import { RatingStars } from "./rating-stars";
import { PolicyBadge } from "./policy-badge";
import { DismissButton } from "./dismiss-button";
import { MeetingTypeBadge } from "./meeting-type-badge";
import { Clock, Users, DollarSign } from "lucide-react";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

interface MeetingCardProps {
  meeting: {
    id: string;
    title: string | null;
    startTime: Date;
    endTime: Date;
    durationMinutes: number;
    attendeeCount: number;
    estimatedCost: string | null;
    isRecurring: boolean | null;
    meetingType?: string | null;
    policyViolations?: unknown;
    dismissed?: boolean | null;
  };
  rating?: { score: number; couldBeEmail: boolean | null } | null;
  isPast?: boolean;
}

export function MeetingCard({ meeting, rating, isPast = false }: MeetingCardProps) {
  const cost = parseFloat(meeting.estimatedCost || "0");
  const isDismissed = meeting.dismissed === true;

  return (
    <div
      className={`border border-[#1e1e3a] p-4 transition-colors ${
        isDismissed
          ? "bg-[#0c0c1e] opacity-50"
          : "bg-[#0f0f22] hover:bg-[#131328]"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <Link
              href={`/dashboard/meetings/${meeting.id}`}
              className={`font-medium truncate transition-colors ${
                isDismissed
                  ? "line-through text-[#5a5a72]"
                  : "hover:text-[#34d399]"
              }`}
            >
              {meeting.title || "Untitled Meeting"}
            </Link>
            {isDismissed && (
              <span
                className="text-[10px] text-[#5a5a72] border border-[#1e1e3a] px-1.5 py-0.5"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                NOT A MEETING
              </span>
            )}
            {!isDismissed && meeting.isRecurring && (
              <span
                className="text-[10px] text-[#5a5a72] border border-[#1e1e3a] px-1.5 py-0.5"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                REC
              </span>
            )}
            {!isDismissed && (
              <MeetingTypeBadge type={meeting.meetingType ?? null} />
            )}
            {!isDismissed && (
              <PolicyBadge
                violations={
                  Array.isArray(meeting.policyViolations)
                    ? (meeting.policyViolations as string[])
                    : null
                }
              />
            )}
          </div>
          <div
            className="flex items-center gap-5 text-xs text-[#5a5a72]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            <span className="flex items-center gap-1.5">
              <Clock className="h-3 w-3" />
              {format(meeting.startTime, "HH:mm")}–{format(meeting.endTime, "HH:mm")}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-3 w-3" />
              {meeting.attendeeCount}
            </span>
            {!isDismissed && (
              <span className="flex items-center gap-1.5 text-[#34d399]">
                <DollarSign className="h-3 w-3" />
                {formatCurrency(cost)}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isPast && !isDismissed && (
            <RatingStars
              meetingId={meeting.id}
              currentRating={rating?.score}
              couldBeEmail={rating?.couldBeEmail || false}
              size="sm"
            />
          )}
          <DismissButton meetingId={meeting.id} dismissed={isDismissed} />
        </div>
      </div>
    </div>
  );
}
