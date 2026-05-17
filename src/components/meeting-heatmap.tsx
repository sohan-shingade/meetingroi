"use client";

import { useEffect, useState } from "react";

interface HeatmapCell {
  count: number;
  totalCost: number;
}

interface HeatmapData {
  matrix: HeatmapCell[][];
}

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// Map display index (0=Mon...6=Sun) to JS day index (0=Sun...6=Sat)
const DAY_INDEX_MAP = [1, 2, 3, 4, 5, 6, 0];

const START_HOUR = 8;
const END_HOUR = 19; // inclusive, so 8am-7pm

function getIntensity(count: number, maxCount: number): string {
  if (count === 0 || maxCount === 0) return "bg-[#0f0f22]";
  const ratio = count / maxCount;
  if (ratio <= 0.25) return "bg-[#34d399]/20";
  if (ratio <= 0.5) return "bg-[#34d399]/40";
  if (ratio <= 0.75) return "bg-[#34d399]/70";
  return "bg-[#34d399]";
}

function formatHour(hour: number): string {
  if (hour === 0) return "12am";
  if (hour < 12) return `${hour}am`;
  if (hour === 12) return "12pm";
  return `${hour - 12}pm`;
}

export function MeetingHeatmap() {
  const [data, setData] = useState<HeatmapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    count: number;
    cost: number;
    day: string;
    hour: string;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analytics/heatmap", { signal: controller.signal })
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch((e) => { if (e.name !== 'AbortError') console.error(e); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <div className="animate-pulse space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 bg-[#161630] rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (!data?.matrix) return null;

  const { matrix } = data;

  // Find max count for intensity scaling
  let maxCount = 0;
  for (let day = 0; day < 7; day++) {
    for (let hour = START_HOUR; hour <= END_HOUR; hour++) {
      if (matrix[day]?.[hour]?.count > maxCount) {
        maxCount = matrix[day][hour].count;
      }
    }
  }

  const hours = Array.from(
    { length: END_HOUR - START_HOUR + 1 },
    (_, i) => START_HOUR + i
  );

  return (
    <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6 relative">
      <div className="overflow-x-auto">
        {/* Header row with day labels */}
        <div
          className="grid gap-px mb-px"
          style={{
            gridTemplateColumns: `48px repeat(7, minmax(40px, 1fr))`,
          }}
        >
          <div />
          {DAY_LABELS.map((label) => (
            <div
              key={label}
              className="text-center text-[10px] text-[#5a5a72] py-1"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Grid rows by hour */}
        {hours.map((hour) => (
          <div
            key={hour}
            className="grid gap-px mb-px"
            style={{
              gridTemplateColumns: `48px repeat(7, minmax(40px, 1fr))`,
            }}
          >
            <div
              className="text-[10px] text-[#5a5a72] flex items-center justify-end pr-2"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {formatHour(hour)}
            </div>
            {DAY_INDEX_MAP.map((dayIdx, displayIdx) => {
              const cell = matrix[dayIdx]?.[hour] || {
                count: 0,
                totalCost: 0,
              };
              return (
                <div
                  key={`${dayIdx}-${hour}`}
                  className={`h-8 ${getIntensity(cell.count, maxCount)} border border-[#1e1e3a]/50 cursor-default transition-colors`}
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setTooltip({
                      x: rect.left + rect.width / 2,
                      y: rect.top - 8,
                      count: cell.count,
                      cost: cell.totalCost,
                      day: DAY_LABELS[displayIdx],
                      hour: formatHour(hour),
                    });
                  }}
                  onMouseLeave={() => setTooltip(null)}
                />
              );
            })}
          </div>
        ))}
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none border border-[#1e1e3a] bg-[#0f0f22] px-3 py-2 shadow-lg"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: "translate(-50%, -100%)",
            fontFamily: "var(--font-mono)",
          }}
        >
          <p className="text-[10px] text-[#6a6a8a]">
            {tooltip.day} {tooltip.hour}
          </p>
          <p className="text-xs text-[#e8e8f0]">
            {tooltip.count} meeting{tooltip.count !== 1 ? "s" : ""}
          </p>
          <p className="text-xs text-[#34d399]">
            ${tooltip.cost.toLocaleString("en-US", { maximumFractionDigits: 0 })}
          </p>
        </div>
      )}
    </div>
  );
}
