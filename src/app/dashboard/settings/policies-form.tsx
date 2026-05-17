"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

interface PolicyData {
  maxDurationMinutes: number | null;
  maxAttendees: number | null;
  requireAgenda: boolean | null;
  recurringReviewDays: number | null;
}

export function PoliciesForm({
  policy,
  isOwner,
}: {
  policy: PolicyData | null;
  isOwner: boolean;
}) {
  const [maxDuration, setMaxDuration] = useState<string>(
    policy?.maxDurationMinutes?.toString() || ""
  );
  const [maxAttendees, setMaxAttendees] = useState<string>(
    policy?.maxAttendees?.toString() || ""
  );
  const [requireAgenda, setRequireAgenda] = useState(
    policy?.requireAgenda ?? false
  );
  const [recurringReviewDays, setRecurringReviewDays] = useState<string>(
    policy?.recurringReviewDays?.toString() || "90"
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxDurationMinutes: maxDuration ? parseInt(maxDuration) : null,
          maxAttendees: maxAttendees ? parseInt(maxAttendees) : null,
          requireAgenda,
          recurringReviewDays: recurringReviewDays
            ? parseInt(recurringReviewDays)
            : null,
        }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } finally {
      setSaving(false);
    }
  };

  const durationOptions = [
    { label: "No limit", value: "" },
    { label: "15 min", value: "15" },
    { label: "30 min", value: "30" },
    { label: "45 min", value: "45" },
    { label: "60 min", value: "60" },
    { label: "90 min", value: "90" },
    { label: "120 min", value: "120" },
  ];

  const reviewOptions = [
    { label: "30 days", value: "30" },
    { label: "60 days", value: "60" },
    { label: "90 days", value: "90" },
    { label: "180 days", value: "180" },
  ];

  if (!isOwner) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-[#5a5a72]">Max Duration</span>
            <p style={{ fontFamily: "var(--font-mono)" }}>
              {policy?.maxDurationMinutes
                ? `${policy.maxDurationMinutes} min`
                : "No limit"}
            </p>
          </div>
          <div>
            <span className="text-[#5a5a72]">Max Attendees</span>
            <p style={{ fontFamily: "var(--font-mono)" }}>
              {policy?.maxAttendees ?? "No limit"}
            </p>
          </div>
          <div>
            <span className="text-[#5a5a72]">Require Agenda</span>
            <p style={{ fontFamily: "var(--font-mono)" }}>
              {policy?.requireAgenda ? "Yes" : "No"}
            </p>
          </div>
          <div>
            <span className="text-[#5a5a72]">Recurring Review</span>
            <p style={{ fontFamily: "var(--font-mono)" }}>
              {policy?.recurringReviewDays
                ? `${policy.recurringReviewDays} days`
                : "90 days"}
            </p>
          </div>
        </div>
        <p
          className="text-xs text-[#5a5a72] border border-[#1e1e3a] px-3 py-2"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Only team owners can edit policies
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-5">
        <div>
          <label
            className="text-xs text-[#5a5a72] mb-1.5 block"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Max Duration
          </label>
          <select
            value={maxDuration}
            onChange={(e) => setMaxDuration(e.target.value)}
            className="w-full bg-[#0a0a18] border border-[#1e1e3a] text-[#e8e8f0] px-3 py-2 text-sm focus:border-[#34d399] focus:outline-none"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {durationOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            className="text-xs text-[#5a5a72] mb-1.5 block"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Max Attendees
          </label>
          <input
            type="number"
            min="1"
            max="200"
            value={maxAttendees}
            onChange={(e) => setMaxAttendees(e.target.value)}
            placeholder="No limit"
            className="w-full bg-[#0a0a18] border border-[#1e1e3a] text-[#e8e8f0] px-3 py-2 text-sm focus:border-[#34d399] focus:outline-none"
            style={{ fontFamily: "var(--font-mono)" }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <p
            className="text-sm text-[#e8e8f0]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Require Agenda
          </p>
          <p className="text-xs text-[#5a5a72] mt-0.5">
            Flag meetings without an agenda in the description
          </p>
        </div>
        <button
          onClick={() => setRequireAgenda(!requireAgenda)}
          className={`rounded-none font-semibold min-w-[80px] px-4 py-2 text-sm transition-colors ${
            requireAgenda
              ? "bg-[#34d399] text-[#0a0a18]"
              : "bg-transparent border border-[#1e1e3a] text-[#5a5a72] hover:border-[#34d399] hover:text-[#34d399]"
          }`}
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {requireAgenda ? "ON" : "OFF"}
        </button>
      </div>

      <div>
        <label
          className="text-xs text-[#5a5a72] mb-1.5 block"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Recurring Meeting Review Interval
        </label>
        <select
          value={recurringReviewDays}
          onChange={(e) => setRecurringReviewDays(e.target.value)}
          className="w-full bg-[#0a0a18] border border-[#1e1e3a] text-[#e8e8f0] px-3 py-2 text-sm focus:border-[#34d399] focus:outline-none"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {reviewOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="text-[#1e1e3a] text-[10px] select-none" style={{ fontFamily: "var(--font-mono)" }}>
        {"─".repeat(80)}
      </div>

      <Button
        onClick={handleSave}
        disabled={saving}
        className="bg-[#34d399] hover:bg-[#2bc48a] text-[#0a0a18] font-semibold rounded-none"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {saved ? "SAVED" : saving ? "..." : "SAVE POLICIES"}
      </Button>
    </div>
  );
}
