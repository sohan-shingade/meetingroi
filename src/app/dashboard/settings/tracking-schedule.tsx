"use client";

import { useState } from "react";

interface TrackingScheduleProps {
  paused: boolean;
  trackingDays: string[] | null;
  excludedCount: number;
}

const ALL_DAYS = [
  { code: "mon", label: "Mon" },
  { code: "tue", label: "Tue" },
  { code: "wed", label: "Wed" },
  { code: "thu", label: "Thu" },
  { code: "fri", label: "Fri" },
  { code: "sat", label: "Sat" },
  { code: "sun", label: "Sun" },
];

const DEFAULT_DAYS = ["mon", "tue", "wed", "thu", "fri"];

export function TrackingSchedule({ paused: initialPaused, trackingDays: initialDays, excludedCount }: TrackingScheduleProps) {
  const [paused, setPaused] = useState(initialPaused);
  const [trackingDays, setTrackingDays] = useState<string[]>(initialDays ?? DEFAULT_DAYS);
  const [saving, setSaving] = useState(false);

  async function updateStatus(data: { paused?: boolean; trackingDays?: string[] }) {
    setSaving(true);
    try {
      await fetch("/api/tracking/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } finally {
      setSaving(false);
    }
  }

  function togglePause() {
    const next = !paused;
    setPaused(next);
    updateStatus({ paused: next });
  }

  function toggleDay(code: string) {
    const next = trackingDays.includes(code)
      ? trackingDays.filter((d) => d !== code)
      : [...trackingDays, code];

    // Don't allow empty
    if (next.length === 0) return;

    setTrackingDays(next);
    updateStatus({ trackingDays: next });
  }

  return (
    <div className="space-y-5">
      {/* Pause/Resume Toggle */}
      <div>
        <p
          className="text-[10px] text-[#5a5a72] tracking-widest uppercase mb-2"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Status
        </p>
        <button
          onClick={togglePause}
          disabled={saving}
          className={`w-full border px-4 py-3 text-xs tracking-widest uppercase transition-colors disabled:opacity-50 ${
            paused
              ? "border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
              : "border-[#34d399]/30 bg-[#34d399]/10 text-[#34d399] hover:bg-[#34d399]/20"
          }`}
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {paused ? "TRACKING PAUSED — click to resume" : "TRACKING ACTIVE — click to pause"}
        </button>
      </div>

      {/* Tracking Days */}
      <div>
        <p
          className="text-[10px] text-[#5a5a72] tracking-widest uppercase mb-2"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Tracking Days
        </p>
        <div className="flex gap-1">
          {ALL_DAYS.map(({ code, label }) => {
            const active = trackingDays.includes(code);
            return (
              <button
                key={code}
                onClick={() => toggleDay(code)}
                disabled={saving}
                className={`flex-1 border px-2 py-2 text-xs transition-colors disabled:opacity-50 ${
                  active
                    ? "border-[#34d399] text-[#34d399] bg-[#34d399]/10"
                    : "border-[#1e1e3a] text-[#5a5a72] bg-[#0a0a18] hover:border-[#5a5a72]"
                }`}
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Excluded Days Count */}
      <div>
        <p
          className="text-[10px] text-[#5a5a72] tracking-widest uppercase mb-1"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Excluded Days
        </p>
        <p className="text-sm text-[#6a6a8a]">
          <span style={{ fontFamily: "var(--font-mono)" }} className="text-[#e8e8f0]">
            {excludedCount}
          </span>{" "}
          {excludedCount === 1 ? "day" : "days"} excluded. You can exclude specific days from the{" "}
          <a href="/dashboard/meetings" className="text-[#34d399] hover:underline" style={{ fontFamily: "var(--font-mono)" }}>
            meetings page
          </a>.
        </p>
      </div>
    </div>
  );
}
