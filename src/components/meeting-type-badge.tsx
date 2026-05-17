import {
  MEETING_TYPE_LABELS,
  MEETING_TYPE_ICONS,
  type MeetingType,
} from "@/lib/meeting-classifier";

interface MeetingTypeBadgeProps {
  type: string | null;
}

export function MeetingTypeBadge({ type }: MeetingTypeBadgeProps) {
  if (!type) return null;

  const meetingType = type as MeetingType;
  const label = MEETING_TYPE_LABELS[meetingType] ?? type;
  const icon = MEETING_TYPE_ICONS[meetingType] ?? "..";

  return (
    <span
      className="text-[10px] text-[#6a6a8a] border border-[#1e1e3a] px-1.5 py-0.5"
      style={{ fontFamily: "var(--font-mono)" }}
    >
      <span className="text-[#34d399]">{icon}</span> {label}
    </span>
  );
}
