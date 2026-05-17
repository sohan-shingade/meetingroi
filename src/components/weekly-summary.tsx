import { formatCurrency } from "@/lib/utils";

interface WeeklySummaryProps {
  report: {
    totalMeetings: number;
    totalHours: number;
    totalCost: number;
    avgRating: number | null;
    couldBeEmailCount: number;
    pctUnnecessary: number | null;
    topCostlyMeetings: { title: string; cost: number }[];
    costByType?: { type: string; count: number; cost: number }[];
  };
}

export function WeeklySummary({ report }: WeeklySummaryProps) {
  return (
    <div className="border border-[#1e1e3a] bg-[#0f0f22]">
      <div className="p-6">
        <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-6" style={{ fontFamily: "var(--font-mono)" }}>
          This Week
        </p>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div>
            <p className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>MEETINGS</p>
            <p className="text-3xl font-bold mt-1" style={{ fontFamily: "var(--font-mono)" }}>{report.totalMeetings}</p>
          </div>
          <div>
            <p className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>HOURS</p>
            <p className="text-3xl font-bold mt-1" style={{ fontFamily: "var(--font-mono)" }}>{report.totalHours.toFixed(1)}</p>
          </div>
          <div>
            <p className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>TOTAL COST</p>
            <p className="text-3xl font-bold text-[#34d399] mt-1" style={{ fontFamily: "var(--font-mono)" }}>
              {formatCurrency(report.totalCost)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>AVG RATING</p>
            <p className="text-3xl font-bold mt-1" style={{ fontFamily: "var(--font-mono)" }}>
              {report.avgRating?.toFixed(1) ?? "\u2014"}
            </p>
          </div>
        </div>
      </div>

      {report.couldBeEmailCount > 0 && (
        <div className="border-t border-[#1e1e3a] px-6 py-4 bg-amber-500/5">
          <p className="text-sm text-amber-400" style={{ fontFamily: "var(--font-mono)" }}>
            {report.couldBeEmailCount} meetings could have been an email
            {report.pctUnnecessary != null && ` (${report.pctUnnecessary.toFixed(0)}%)`}
          </p>
        </div>
      )}

      {report.topCostlyMeetings.length > 0 && (
        <div className="border-t border-[#1e1e3a] p-6">
          <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4" style={{ fontFamily: "var(--font-mono)" }}>
            Most Expensive
          </p>
          <div className="space-y-0">
            {report.topCostlyMeetings.map((m, i) => (
              <div key={i} className="flex items-center justify-between text-sm py-2 border-b border-[#1e1e3a] last:border-0">
                <span className="truncate text-[#6a6a8a]">{m.title}</span>
                <span className="font-semibold text-[#34d399] shrink-0 ml-4" style={{ fontFamily: "var(--font-mono)" }}>
                  {formatCurrency(m.cost)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {report.costByType && report.costByType.length > 0 && (
        <div className="border-t border-[#1e1e3a] p-6">
          <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4" style={{ fontFamily: "var(--font-mono)" }}>
            Cost by Type
          </p>
          <div className="space-y-0">
            {report.costByType.map((item) => (
              <div key={item.type} className="flex items-center justify-between text-sm py-2 border-b border-[#1e1e3a] last:border-0">
                <div className="flex items-center gap-3">
                  <span className="text-[#6a6a8a] capitalize">{item.type}</span>
                  <span className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                    {item.count} mtg
                  </span>
                </div>
                <span className="font-semibold text-[#34d399] shrink-0 ml-4" style={{ fontFamily: "var(--font-mono)" }}>
                  {formatCurrency(item.cost)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
