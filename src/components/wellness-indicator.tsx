"use client";

import { useEffect, useState } from "react";

interface WellnessData {
  avgMeetingsPerDay: number;
  heavyDays: number;
  afterHoursMeetings: number;
  backToBackChains: number;
  avgGapMinutes: number;
  riskLevel: "healthy" | "watch" | "burnout-risk";
}

const riskConfig = {
  healthy: {
    color: "#34d399",
    label: "HEALTHY",
    bg: "rgba(52, 211, 153, 0.05)",
    border: "rgba(52, 211, 153, 0.2)",
  },
  watch: {
    color: "#fbbf24",
    label: "WATCH",
    bg: "rgba(251, 191, 36, 0.05)",
    border: "rgba(251, 191, 36, 0.2)",
  },
  "burnout-risk": {
    color: "#f87171",
    label: "AT RISK",
    bg: "rgba(248, 113, 113, 0.05)",
    border: "rgba(248, 113, 113, 0.2)",
  },
};

export function WellnessIndicator() {
  const [data, setData] = useState<WellnessData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analytics/wellness", { signal: controller.signal })
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch((e) => { if (e.name !== 'AbortError') console.error(e); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6 animate-pulse">
        <div className="h-12 bg-[#161630]" />
      </div>
    );
  }

  if (!data) return null;

  const config = riskConfig[data.riskLevel];

  return (
    <div
      className="border bg-[#0f0f22] p-6"
      style={{ borderColor: config.border }}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <p
              className="text-xs text-[#5a5a72] tracking-widest uppercase"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Work-Life Balance
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: config.color }}
            />
            <span
              className="text-xs tracking-widest font-medium"
              style={{
                fontFamily: "var(--font-mono)",
                color: config.color,
              }}
            >
              {config.label}
            </span>
            <span
              className="text-xs text-[#5a5a72] ml-2"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {expanded ? "[-]" : "[+]"}
            </span>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="mt-5 space-y-3">
          <MetricRow
            label="Avg meetings/day"
            value={data.avgMeetingsPerDay.toString()}
            threshold={data.avgMeetingsPerDay > 6 ? "high" : data.avgMeetingsPerDay < 4 ? "ok" : "mid"}
          />
          <MetricRow
            label="Heavy days (>6h)"
            value={`${data.heavyDays}%`}
            threshold={data.heavyDays > 30 ? "high" : data.heavyDays < 10 ? "ok" : "mid"}
          />
          <MetricRow
            label="After-hours meetings"
            value={data.afterHoursMeetings.toString()}
            threshold={data.afterHoursMeetings > 8 ? "high" : data.afterHoursMeetings < 3 ? "ok" : "mid"}
          />
          <MetricRow
            label="Back-to-back chains"
            value={`${data.backToBackChains} days`}
            threshold={data.backToBackChains > 5 ? "high" : data.backToBackChains < 2 ? "ok" : "mid"}
          />
          <MetricRow
            label="Avg gap between meetings"
            value={`${data.avgGapMinutes} min`}
            threshold={data.avgGapMinutes < 10 ? "high" : data.avgGapMinutes > 30 ? "ok" : "mid"}
          />
        </div>
      )}
    </div>
  );
}

function MetricRow({
  label,
  value,
  threshold,
}: {
  label: string;
  value: string;
  threshold: "ok" | "mid" | "high";
}) {
  const color =
    threshold === "ok"
      ? "#34d399"
      : threshold === "mid"
        ? "#fbbf24"
        : "#f87171";

  return (
    <div className="flex items-center justify-between">
      <span
        className="text-xs text-[#5a5a72] tracking-wider"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {label}
      </span>
      <span
        className="text-xs font-medium"
        style={{ fontFamily: "var(--font-mono)", color }}
      >
        {value}
      </span>
    </div>
  );
}
