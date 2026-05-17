"use client";

import { useEffect, useState } from "react";

interface StreakData {
  currentStreak: number;
  longestStreak: number;
  totalFreeDays: number;
  totalDays: number;
  dailyData: { date: string; free: boolean }[];
}

export function StreakDisplay() {
  const [data, setData] = useState<StreakData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analytics/streaks", { signal: controller.signal })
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

  return (
    <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
      <p
        className="text-xs text-[#5a5a72] tracking-widest uppercase mb-5"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        Meeting-Free Streak
      </p>

      <div className="flex items-baseline gap-2 mb-6">
        <span
          className="text-5xl font-bold text-[#34d399]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {data.currentStreak}
        </span>
        <span
          className="text-sm text-[#5a5a72] tracking-widest"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          DAYS
        </span>
      </div>

      {/* 30-day strip */}
      <div className="flex gap-1 mb-5">
        {[...data.dailyData].reverse().map((day) => (
          <div
            key={day.date}
            className="flex-1 h-3 min-w-[6px]"
            style={{
              backgroundColor: day.free ? "#34d399" : "#161630",
            }}
            title={`${day.date}: ${day.free ? "Free" : "Meetings"}`}
          />
        ))}
      </div>

      <div className="flex gap-6">
        <div>
          <span
            className="text-xs text-[#5a5a72] tracking-wider"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            LONGEST:{" "}
          </span>
          <span
            className="text-sm text-[#e0e0e0] font-semibold"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {data.longestStreak}d
          </span>
        </div>
        <div>
          <span
            className="text-xs text-[#5a5a72] tracking-wider"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            FREE DAYS:{" "}
          </span>
          <span
            className="text-sm text-[#e0e0e0] font-semibold"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {data.totalFreeDays}/{data.totalDays}
          </span>
        </div>
      </div>
    </div>
  );
}
