interface PolicyBadgeProps {
  violations: string[] | null;
}

export function PolicyBadge({ violations }: PolicyBadgeProps) {
  if (!violations || violations.length === 0) return null;

  const labels: Record<string, string> = {
    over_time: "OVER TIME",
    too_many_attendees: "TOO MANY",
    no_agenda: "NO AGENDA",
  };

  return (
    <>
      {violations.map((v) => (
        <span
          key={v}
          className="border border-red-500/30 bg-red-500/10 text-red-400 text-[10px] px-1.5 py-0.5 shrink-0"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {labels[v] || v.toUpperCase()}
        </span>
      ))}
    </>
  );
}
