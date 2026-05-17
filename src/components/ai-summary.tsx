"use client";

import { useState } from "react";

interface AiSummaryProps {
  meetingId: string;
  meetingTitle: string;
  attendeeCount: number;
  durationMinutes: number;
}

interface SummaryData {
  summary: string;
  keyDecisions: string[];
  suggestedActionItems: string[];
}

export function AiSummary({
  meetingId,
  meetingTitle,
  attendeeCount,
  durationMinutes,
}: AiSummaryProps) {
  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/meetings/${meetingId}/summary`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error("Failed to generate summary");
      const result = await res.json();
      setData(result);
    } catch {
      setError("Failed to generate summary. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {!data && !loading && (
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="px-4 py-2 text-xs tracking-widest uppercase border border-[#1e1e3a] bg-[#0a0a18] text-[#5a5a72] hover:text-[#34d399] hover:border-[#34d399] transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Generate Summary
        </button>
      )}

      {loading && (
        <div className="flex items-center gap-3">
          <div className="h-3 w-3 border border-[#34d399] border-t-transparent animate-spin" />
          <span
            className="text-xs text-[#5a5a72] tracking-widest"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Generating...
          </span>
        </div>
      )}

      {error && (
        <p
          className="text-xs text-red-400"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {error}
        </p>
      )}

      {data && (
        <div className="space-y-5">
          {/* Summary */}
          <div>
            <p
              className="text-[10px] text-[#5a5a72] tracking-widest uppercase mb-2"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Summary
            </p>
            <p className="text-sm text-[#a0a0b0] leading-relaxed">
              {data.summary}
            </p>
          </div>

          {/* Key Decisions */}
          {data.keyDecisions.length > 0 && (
            <div>
              <p
                className="text-[10px] text-[#5a5a72] tracking-widest uppercase mb-2"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                Key Decisions
              </p>
              <ul className="space-y-1.5">
                {data.keyDecisions.map((decision, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-[#a0a0b0]">
                    <span
                      className="text-[#34d399] mt-0.5 shrink-0"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      &gt;
                    </span>
                    {decision}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Suggested Action Items */}
          {data.suggestedActionItems.length > 0 && (
            <div>
              <p
                className="text-[10px] text-[#5a5a72] tracking-widest uppercase mb-2"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                Suggested Action Items
              </p>
              <ul className="space-y-1.5">
                {data.suggestedActionItems.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-[#a0a0b0]">
                    <span
                      className="text-[#5a5a72] mt-0.5 shrink-0"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      [ ]
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Regenerate */}
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="text-xs text-[#5a5a72] hover:text-[#34d399] transition-colors tracking-widest uppercase"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Regenerate
          </button>
        </div>
      )}
    </div>
  );
}
