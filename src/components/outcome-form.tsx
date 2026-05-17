"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface OutcomeFormProps {
  meetingId: string;
  meetingCost: number;
  initialOutcome?: {
    decisionsCount: number | null;
    estimatedValueGenerated: string | null;
    notes: string | null;
  } | null;
}

export function OutcomeForm({
  meetingId,
  meetingCost,
  initialOutcome,
}: OutcomeFormProps) {
  const [decisionsCount, setDecisionsCount] = useState(
    initialOutcome?.decisionsCount ?? 0
  );
  const [estimatedValue, setEstimatedValue] = useState(
    initialOutcome?.estimatedValueGenerated
      ? parseFloat(initialOutcome.estimatedValueGenerated)
      : 0
  );
  const [notes, setNotes] = useState(initialOutcome?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialMount = useRef(true);

  const save = useCallback(
    async (dc: number, ev: number, n: string) => {
      setSaving(true);
      setSaved(false);
      try {
        await fetch("/api/outcomes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            meetingId,
            decisionsCount: dc,
            estimatedValueGenerated: ev,
            notes: n,
          }),
        });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } catch {
        // silently fail
      } finally {
        setSaving(false);
      }
    },
    [meetingId]
  );

  const debouncedSave = useCallback(
    (dc: number, ev: number, n: string) => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      debounceTimer.current = setTimeout(() => save(dc, ev, n), 500);
    },
    [save]
  );

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    debouncedSave(decisionsCount, estimatedValue, notes);
  }, [decisionsCount, estimatedValue, notes, debouncedSave]);

  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, []);

  const roi =
    estimatedValue > 0 && meetingCost > 0
      ? estimatedValue / meetingCost
      : null;
  const netValue = estimatedValue - meetingCost;

  return (
    <div className="space-y-5">
      {/* Decisions counter */}
      <div>
        <label
          className="block text-xs text-[#5a5a72] tracking-widest uppercase mb-2"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Decisions Made
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDecisionsCount(Math.max(0, decisionsCount - 1))}
            className="h-9 w-9 border border-[#1e1e3a] bg-[#0a0a18] text-[#5a5a72] hover:text-white hover:border-[#34d399] transition-colors flex items-center justify-center"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            -
          </button>
          <span
            className="text-2xl font-bold min-w-[3ch] text-center"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {decisionsCount}
          </span>
          <button
            type="button"
            onClick={() => setDecisionsCount(decisionsCount + 1)}
            className="h-9 w-9 border border-[#1e1e3a] bg-[#0a0a18] text-[#5a5a72] hover:text-white hover:border-[#34d399] transition-colors flex items-center justify-center"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            +
          </button>
        </div>
      </div>

      {/* Estimated value */}
      <div>
        <label
          className="block text-xs text-[#5a5a72] tracking-widest uppercase mb-2"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Estimated Value Generated
        </label>
        <div className="relative">
          <span
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5a5a72]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            $
          </span>
          <input
            type="number"
            min={0}
            step={100}
            value={estimatedValue || ""}
            onChange={(e) =>
              setEstimatedValue(parseFloat(e.target.value) || 0)
            }
            placeholder="0"
            className="w-full h-10 pl-7 pr-3 bg-[#0a0a18] border border-[#1e1e3a] text-white placeholder:text-[#2a2a3a] focus:border-[#34d399] focus:outline-none transition-colors"
            style={{ fontFamily: "var(--font-mono)" }}
          />
        </div>
      </div>

      {/* ROI display */}
      {estimatedValue > 0 && (
        <div className="border border-[#1e1e3a] bg-[#0a0a18] p-4">
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-2"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Return on Investment
          </p>
          {roi !== null && roi >= 1 ? (
            <p
              className="text-2xl font-bold text-[#34d399]"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              ROI: {roi.toFixed(1)}x
            </p>
          ) : (
            <p
              className="text-2xl font-bold text-red-400"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              ROI: -${Math.abs(netValue).toLocaleString("en-US", { maximumFractionDigits: 0 })}
            </p>
          )}
          <p
            className="text-xs text-[#5a5a72] mt-1"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            ${estimatedValue.toLocaleString("en-US", { maximumFractionDigits: 0 })} value / ${meetingCost.toLocaleString("en-US", { maximumFractionDigits: 0 })} cost
          </p>
        </div>
      )}

      {/* Notes */}
      <div>
        <label
          className="block text-xs text-[#5a5a72] tracking-widest uppercase mb-2"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Notes
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="What value did this meeting create?"
          className="w-full p-3 bg-[#0a0a18] border border-[#1e1e3a] text-white placeholder:text-[#2a2a3a] focus:border-[#34d399] focus:outline-none transition-colors resize-none text-sm"
          style={{ fontFamily: "var(--font-mono)" }}
        />
      </div>

      {/* Save status */}
      <div
        className="text-xs text-[#5a5a72] h-4"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {saving && "Saving..."}
        {saved && <span className="text-[#34d399]">Saved</span>}
      </div>
    </div>
  );
}
