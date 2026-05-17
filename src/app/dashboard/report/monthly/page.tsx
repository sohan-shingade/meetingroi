"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface MonthlyReportData {
  month: string;
  monthLabel: string;
  totalMeetings: number;
  totalHours: number;
  totalCost: number;
  avgRating: number | null;
  changes: {
    cost: number | null;
    meetings: number | null;
    hours: number | null;
    rating: number | null;
  };
  bestMeeting: { title: string; cost: number; rating: number } | null;
  worstMeeting: { title: string; cost: number; rating: number } | null;
  couldBeEmail: {
    count: number;
    estimatedSavings: number;
  };
  costByType: { type: string; count: number; cost: number; hours: number }[];
  patternsDetected: number;
  topRecommendations: {
    action: string;
    title: string;
    description: string;
    monthlySavings: number;
  }[];
  totalRecommendationSavings: number;
}

function ChangeBadge({ value, inverse }: { value: number | null; inverse?: boolean }) {
  if (value === null) return null;
  // For cost: increase is bad (red), decrease is good (green)
  // For rating: increase is good (green), decrease is bad (red)
  const isPositive = inverse ? value > 0 : value < 0;
  const color = isPositive ? "text-[#34d399]" : "text-red-400";
  const prefix = value > 0 ? "+" : "";

  return (
    <span
      className={`text-xs ${color} ml-2`}
      style={{ fontFamily: "var(--font-mono)" }}
    >
      {prefix}{value.toFixed(1)}%
    </span>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64 bg-[#161630]" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Skeleton className="h-24 bg-[#161630]" />
        <Skeleton className="h-24 bg-[#161630]" />
        <Skeleton className="h-24 bg-[#161630]" />
        <Skeleton className="h-24 bg-[#161630]" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Skeleton className="h-32 bg-[#161630]" />
        <Skeleton className="h-32 bg-[#161630]" />
      </div>
      <Skeleton className="h-48 bg-[#161630]" />
    </div>
  );
}

export default function MonthlyReportPage() {
  const [data, setData] = useState<MonthlyReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchReport() {
      try {
        const res = await fetch("/api/report/monthly", {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to fetch monthly report");
        const json = await res.json();
        setData(json);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError("Failed to load monthly report");
      } finally {
        setLoading(false);
      }
    }

    fetchReport();

    return () => controller.abort();
  }, []);

  return (
    <div className="space-y-8">
      {/* Report type tabs */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-6 mb-4">
            <Link
              href="/dashboard/report"
              className="text-sm text-[#5a5a72] hover:text-[#e8e8f0] transition-colors pb-1"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              WEEKLY
            </Link>
            <span
              className="text-sm text-[#e8e8f0] border-b-2 border-[#34d399] pb-1"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              MONTHLY
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Monthly Report</h1>
          <p className="text-sm text-[#5a5a72] mt-1">
            Deep-dive into your monthly meeting spend
          </p>
        </div>
      </div>

      {loading && <ReportSkeleton />}
      {error && (
        <div className="border border-red-500/20 bg-red-500/5 p-6 text-center">
          <p className="text-sm text-red-400" style={{ fontFamily: "var(--font-mono)" }}>
            {error}
          </p>
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {/* Month heading */}
          <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
            <p
              className="text-xs text-[#5a5a72] tracking-widest uppercase mb-1"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {data.monthLabel}
            </p>
            <p className="text-xs text-[#6a6a8a]" style={{ fontFamily: "var(--font-mono)" }}>
              {data.patternsDetected} patterns detected
            </p>
          </div>

          {/* 4 metric cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="border border-[#1e1e3a] bg-[#0f0f22] p-5">
              <p className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                TOTAL COST
              </p>
              <p className="text-2xl font-bold text-[#34d399] mt-1" style={{ fontFamily: "var(--font-mono)" }}>
                {formatCurrency(data.totalCost)}
              </p>
              <ChangeBadge value={data.changes.cost} />
            </div>
            <div className="border border-[#1e1e3a] bg-[#0f0f22] p-5">
              <p className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                MEETINGS
              </p>
              <p className="text-2xl font-bold mt-1" style={{ fontFamily: "var(--font-mono)" }}>
                {data.totalMeetings}
              </p>
              <ChangeBadge value={data.changes.meetings} />
            </div>
            <div className="border border-[#1e1e3a] bg-[#0f0f22] p-5">
              <p className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                HOURS
              </p>
              <p className="text-2xl font-bold mt-1" style={{ fontFamily: "var(--font-mono)" }}>
                {data.totalHours}
              </p>
              <ChangeBadge value={data.changes.hours} />
            </div>
            <div className="border border-[#1e1e3a] bg-[#0f0f22] p-5">
              <p className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                AVG RATING
              </p>
              <p className="text-2xl font-bold mt-1" style={{ fontFamily: "var(--font-mono)" }}>
                {data.avgRating?.toFixed(1) ?? "\u2014"}
              </p>
              <ChangeBadge value={data.changes.rating} inverse />
            </div>
          </div>

          {/* Best / Worst meeting cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="border border-[#1e1e3a] bg-[#0f0f22] p-5">
              <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-3" style={{ fontFamily: "var(--font-mono)" }}>
                Best Meeting
              </p>
              {data.bestMeeting ? (
                <>
                  <p className="font-semibold text-[#e8e8f0] text-sm truncate">
                    {data.bestMeeting.title}
                  </p>
                  <div className="flex items-center gap-4 mt-2">
                    <span className="text-sm text-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>
                      {data.bestMeeting.rating}/5
                    </span>
                    <span className="text-sm text-[#6a6a8a]" style={{ fontFamily: "var(--font-mono)" }}>
                      {formatCurrency(data.bestMeeting.cost)}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#5a5a72]">No rated meetings over $50</p>
              )}
            </div>
            <div className="border border-[#1e1e3a] bg-[#0f0f22] p-5">
              <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-3" style={{ fontFamily: "var(--font-mono)" }}>
                Worst Meeting
              </p>
              {data.worstMeeting ? (
                <>
                  <p className="font-semibold text-[#e8e8f0] text-sm truncate">
                    {data.worstMeeting.title}
                  </p>
                  <div className="flex items-center gap-4 mt-2">
                    <span className="text-sm text-red-400" style={{ fontFamily: "var(--font-mono)" }}>
                      {data.worstMeeting.rating}/5
                    </span>
                    <span className="text-sm text-[#6a6a8a]" style={{ fontFamily: "var(--font-mono)" }}>
                      {formatCurrency(data.worstMeeting.cost)}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#5a5a72]">No rated meetings over $100</p>
              )}
            </div>
          </div>

          {/* Cost by type */}
          {data.costByType.length > 0 && (
            <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
              <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4" style={{ fontFamily: "var(--font-mono)" }}>
                Cost by Type
              </p>
              <div className="space-y-0">
                {data.costByType.map((item) => (
                  <div
                    key={item.type}
                    className="flex items-center justify-between text-sm py-2.5 border-b border-[#1e1e3a] last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-[#e8e8f0] capitalize">{item.type}</span>
                      <span className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                        {item.count} mtg / {item.hours}h
                      </span>
                    </div>
                    <span className="font-semibold text-[#34d399] shrink-0" style={{ fontFamily: "var(--font-mono)" }}>
                      {formatCurrency(item.cost)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Could be email callout */}
          {data.couldBeEmail.count > 0 && (
            <div className="border border-amber-500/30 bg-amber-500/5 p-6">
              <p className="text-xs text-amber-400 tracking-widest uppercase mb-2" style={{ fontFamily: "var(--font-mono)" }}>
                Could Have Been an Email
              </p>
              <p className="text-2xl font-bold text-amber-400" style={{ fontFamily: "var(--font-mono)" }}>
                {data.couldBeEmail.count} meetings
              </p>
              <p className="text-sm text-[#6a6a8a] mt-1" style={{ fontFamily: "var(--font-mono)" }}>
                Estimated savings: {formatCurrency(data.couldBeEmail.estimatedSavings)}
              </p>
            </div>
          )}

          {/* Top 3 recommendations */}
          {data.topRecommendations.length > 0 && (
            <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
              <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4" style={{ fontFamily: "var(--font-mono)" }}>
                Top Recommendations
              </p>
              <div className="space-y-4">
                {data.topRecommendations.map((rec, i) => (
                  <div key={i} className="border-b border-[#1e1e3a] pb-4 last:border-0 last:pb-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#e8e8f0]">
                          {rec.title}
                        </p>
                        <p className="text-xs text-[#6a6a8a] mt-1">
                          {rec.description}
                        </p>
                      </div>
                      {rec.monthlySavings > 0 && (
                        <span className="text-sm font-bold text-[#34d399] shrink-0" style={{ fontFamily: "var(--font-mono)" }}>
                          {formatCurrency(rec.monthlySavings)}/mo
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {data.totalRecommendationSavings > 0 && (
                <div className="mt-4 pt-4 border-t border-[#1e1e3a] flex items-center justify-between">
                  <span className="text-xs text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                    TOTAL POTENTIAL SAVINGS
                  </span>
                  <span className="text-lg font-bold text-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>
                    {formatCurrency(data.totalRecommendationSavings)}/mo
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
