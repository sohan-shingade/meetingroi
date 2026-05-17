"use client";

import { useEffect, useState } from "react";
import { formatCurrency } from "@/lib/utils";
import type { Recommendation } from "@/lib/recommendation-engine";
import { Skeleton } from "@/components/ui/skeleton";

interface RecommendationsData {
  recommendations: Recommendation[];
  totalMonthlySavings: number;
  totalAnnualSavings: number;
}

const ACTION_LABELS: Record<string, string> = {
  cancel: "CANCEL",
  reduce_frequency: "REDUCE FREQUENCY",
  shorten: "SHORTEN",
  convert_async: "CONVERT TO ASYNC",
  add_agenda: "ADD AGENDA",
  set_end_date: "SET END DATE",
  review: "REVIEW",
};

const PRIORITY_STYLES: Record<string, { border: string; text: string; bg: string }> = {
  high: { border: "border-red-500/50", text: "text-red-400", bg: "bg-red-500/10" },
  medium: { border: "border-yellow-500/50", text: "text-yellow-400", bg: "bg-yellow-500/10" },
  low: { border: "border-[#5a5a72]", text: "text-[#6a6a8a]", bg: "bg-[#1e1e3a]/50" },
};

export function RecommendationList() {
  const [data, setData] = useState<RecommendationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchRecommendations() {
      try {
        const res = await fetch("/api/analytics/recommendations", {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to fetch recommendations");
        const json = await res.json();
        setData(json);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError("Failed to load recommendations");
      } finally {
        setLoading(false);
      }
    }

    fetchRecommendations();

    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 bg-[#161630]" />
        <Skeleton className="h-20 bg-[#161630]" />
        <Skeleton className="h-20 bg-[#161630]" />
        <Skeleton className="h-20 bg-[#161630]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-red-500/20 bg-red-500/5 p-6 text-center">
        <p className="text-sm text-red-400" style={{ fontFamily: "var(--font-mono)" }}>
          {error}
        </p>
      </div>
    );
  }

  if (!data || data.recommendations.length === 0) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center space-y-4">
        <p className="text-lg font-semibold text-[#e8e8f0]">
          No recommendations yet
        </p>
        <p className="text-sm text-[#6a6a8a] max-w-md mx-auto">
          Rate more meetings to get actionable suggestions. The engine needs at
          least 3 ratings on recurring meetings to generate recommendations.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Total Savings Header */}
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p
          className="text-xs text-[#5a5a72] tracking-widest uppercase mb-2"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          TOTAL SAVINGS POTENTIAL
        </p>
        <p
          className="text-4xl font-bold text-[#34d399]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {formatCurrency(data.totalMonthlySavings)}
          <span className="text-lg text-[#5a5a72] font-normal">/month</span>
        </p>
        <p
          className="text-sm text-[#6a6a8a] mt-1"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {formatCurrency(data.totalAnnualSavings)} annually
        </p>
      </div>

      {/* Recommendation Cards */}
      <div className="space-y-3">
        {data.recommendations.map((rec) => {
          const priorityStyle = PRIORITY_STYLES[rec.priority] || PRIORITY_STYLES.low;

          return (
            <div
              key={rec.id}
              className={`border ${priorityStyle.border} bg-[#0f0f22] p-5`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <span
                      className={`text-[10px] tracking-widest px-2 py-0.5 ${priorityStyle.bg} ${priorityStyle.text}`}
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {rec.priority.toUpperCase()}
                    </span>
                    <span
                      className="text-[10px] tracking-widest text-[#5a5a72]"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {ACTION_LABELS[rec.action] || rec.action.toUpperCase()}
                    </span>
                  </div>
                  <p className="font-semibold text-[#e8e8f0] text-sm">
                    {rec.title}
                  </p>
                  <p className="text-xs text-[#6a6a8a] mt-1 leading-relaxed">
                    {rec.description}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  {rec.monthlySavings > 0 ? (
                    <>
                      <p
                        className="text-lg font-bold text-[#34d399]"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {formatCurrency(rec.monthlySavings)}
                      </p>
                      <p
                        className="text-xs text-[#5a5a72]"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {formatCurrency(rec.annualSavings)}/yr
                      </p>
                    </>
                  ) : (
                    <p
                      className="text-xs text-[#5a5a72]"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      Improves score
                      <br />
                      by ~40%
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
