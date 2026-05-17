interface RoiBadgeProps {
  cost: number;
  value: number | null;
}

export function RoiBadge({ cost, value }: RoiBadgeProps) {
  if (value === null || value === undefined) return null;

  const roi = cost > 0 ? value / cost : 0;
  const netValue = value - cost;
  const isPositive = roi >= 1;

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium border ${
        isPositive
          ? "text-[#34d399] border-[#34d399]/30 bg-[#34d399]/5"
          : "text-red-400 border-red-400/30 bg-red-400/5"
      }`}
      style={{ fontFamily: "var(--font-mono)" }}
    >
      {isPositive
        ? `ROI: ${roi.toFixed(1)}x`
        : `ROI: -$${Math.abs(netValue).toLocaleString("en-US", { maximumFractionDigits: 0 })}`}
    </span>
  );
}
