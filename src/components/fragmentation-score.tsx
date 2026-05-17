"use client";

import { useEffect, useState } from "react";

interface FragmentationData {
  weeklyAvg: number;
  daily: { date: string; fragmentationPct: number; shortGaps: number; totalGaps: number }[];
  todayFragmentation: number;
  todayShortGaps: number;
}

export function FragmentationScore() {
  const [data, setData] = useState<FragmentationData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analytics/fragmentation", { signal: controller.signal })
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch((e) => { if (e.name !== "AbortError") console.error(e); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6 animate-pulse">
        <div className="h-20 bg-[#161630]" />
      </div>
    );
  }

  if (!data) return null;

  const pct = data.todayFragmentation;
  const color =
    pct < 30 ? "#34d399" : pct < 60 ? "#fbbf24" : "#f87171";

  return (
    <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
      <div className="flex items-start justify-between">
        <div>
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-3"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Fragmentation
          </p>
          <div className="flex items-baseline gap-2">
            <span
              className="text-5xl font-bold"
              style={{ fontFamily: "var(--font-mono)", color }}
            >
              {pct}%
            </span>
          </div>
          <p
            className="text-xs text-[#5a5a72] tracking-wider mt-2"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {data.todayShortGaps} short gaps today
          </p>
        </div>
        <div className="text-right">
          <p
            className="text-xs text-[#5a5a72] tracking-wider"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            20-DAY AVG
          </p>
          <p
            className="text-lg font-bold mt-1"
            style={{
              fontFamily: "var(--font-mono)",
              color:
                data.weeklyAvg < 30
                  ? "#34d399"
                  : data.weeklyAvg < 60
                    ? "#fbbf24"
                    : "#f87171",
            }}
          >
            {data.weeklyAvg}%
          </p>
        </div>
      </div>
    </div>
  );
}
