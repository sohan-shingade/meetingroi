"use client";

import { useEffect, useState } from "react";

interface FocusData {
  weeklyAvg: {
    meetingHours: number;
    focusHours: number;
    ratio: number;
  };
  daily: { date: string; meetingHours: number; focusHours: number }[];
  todayFocus: number;
}

export function FocusMeter() {
  const [data, setData] = useState<FocusData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analytics/focus-time", { signal: controller.signal })
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch((e) => { if (e.name !== 'AbortError') console.error(e); })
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

  const focusPct = Math.round(data.weeklyAvg.ratio * 100);
  const meetingPct = 100 - focusPct;
  const avgTotal = data.weeklyAvg.focusHours + data.weeklyAvg.meetingHours;

  return (
    <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
      <p
        className="text-xs text-[#5a5a72] tracking-widest uppercase mb-5"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        Focus Time Today
      </p>

      <div className="flex items-baseline gap-2 mb-6">
        <span
          className="text-5xl font-bold text-[#34d399]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {data.todayFocus.toFixed(1)}h
        </span>
        <span
          className="text-sm text-[#5a5a72] tracking-widest"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          REMAINING
        </span>
      </div>

      {/* Weekly focus vs meeting bar */}
      <div className="mb-3">
        <div className="flex h-3 w-full overflow-hidden">
          <div
            className="h-full"
            style={{
              width: `${focusPct}%`,
              backgroundColor: "#34d399",
            }}
          />
          <div
            className="h-full"
            style={{
              width: `${meetingPct}%`,
              backgroundColor: "#1e1e3a",
            }}
          />
        </div>
        <div
          className="flex justify-between mt-2 text-[10px] text-[#5a5a72] tracking-wider"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          <span>
            <span className="text-[#34d399]">{focusPct}%</span> FOCUS
          </span>
          <span>{meetingPct}% MEETINGS</span>
        </div>
      </div>

      <p
        className="text-xs text-[#5a5a72] tracking-wider"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {data.weeklyAvg.focusHours} hrs avg/day
        {avgTotal > 0 && (
          <span className="text-[#1e1e3a] mx-2">|</span>
        )}
        {avgTotal > 0 && (
          <span>
            {data.weeklyAvg.meetingHours} hrs meetings
          </span>
        )}
      </p>
    </div>
  );
}
