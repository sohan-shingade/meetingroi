"use client";

import { useEffect, useState } from "react";
import { MEETING_TYPE_ICONS } from "@/lib/meeting-classifier";
import { Skeleton } from "@/components/ui/skeleton";

interface WeeklyRating {
  week: string;
  avgRating: number | null;
}

interface ScorecardMeeting {
  title: string;
  meetingType: string;
  occurrencesPerMonth: number;
  monthlyCost: number;
  yearlyCost: number;
  currentAvgRating: number | null;
  previousAvgRating: number | null;
  trend: "improving" | "declining" | "stable" | "new";
  couldBeEmailPct: number;
  weeklyRatings: WeeklyRating[];
}

type SortKey =
  | "title"
  | "meetingType"
  | "occurrencesPerMonth"
  | "monthlyCost"
  | "currentAvgRating"
  | "trend"
  | "couldBeEmailPct";

function getTrendDisplay(trend: string) {
  switch (trend) {
    case "improving":
      return <span className="text-[#34d399] font-bold">&uarr;</span>;
    case "declining":
      return <span className="text-red-400 font-bold">&darr;</span>;
    case "stable":
      return <span className="text-yellow-400 font-bold">&rarr;</span>;
    case "new":
      return (
        <span
          className="text-[#5a5a72] text-xs tracking-widest"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          NEW
        </span>
      );
    default:
      return null;
  }
}

function getRatingColor(rating: number | null): string {
  if (rating === null) return "text-[#5a5a72]";
  if (rating >= 3.5) return "text-[#34d399]";
  if (rating >= 2.5) return "text-yellow-400";
  return "text-red-400";
}

export function ScorecardTable() {
  const [data, setData] = useState<ScorecardMeeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>("monthlyCost");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analytics/recurring-scorecard", { signal: controller.signal })
      .then((res) => res.json())
      .then((d) => setData(d.meetings || []))
      .catch((e) => {
        if (e.name !== "AbortError") console.error(e);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const sorted = [...data].sort((a, b) => {
    let aVal: number | string;
    let bVal: number | string;

    switch (sortKey) {
      case "title":
        aVal = a.title.toLowerCase();
        bVal = b.title.toLowerCase();
        break;
      case "meetingType":
        aVal = a.meetingType;
        bVal = b.meetingType;
        break;
      case "trend": {
        const trendOrder = { declining: 0, stable: 1, new: 2, improving: 3 };
        aVal = trendOrder[a.trend] ?? 2;
        bVal = trendOrder[b.trend] ?? 2;
        break;
      }
      default:
        aVal = a[sortKey] ?? -1;
        bVal = b[sortKey] ?? -1;
    }

    if (aVal < bVal) return sortDir === "asc" ? -1 : 1;
    if (aVal > bVal) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 bg-[#161630]" />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center">
        <p
          className="text-[#5a5a72]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          No recurring meetings found. Recurring meetings will appear here after
          syncing.
        </p>
      </div>
    );
  }

  const headers: { key: SortKey; label: string }[] = [
    { key: "title", label: "Title" },
    { key: "meetingType", label: "Type" },
    { key: "occurrencesPerMonth", label: "Freq" },
    { key: "monthlyCost", label: "Monthly Cost" },
    { key: "currentAvgRating", label: "Rating" },
    { key: "trend", label: "Trend" },
    { key: "couldBeEmailPct", label: "Email%" },
  ];

  return (
    <div className="border border-[#1e1e3a] bg-[#0f0f22] overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[#1e1e3a]">
            {headers.map((h) => (
              <th
                key={h.key}
                onClick={() => handleSort(h.key)}
                className="px-4 py-3 text-left text-xs text-[#5a5a72] tracking-widest uppercase cursor-pointer hover:text-[#e8e8f0] select-none transition-colors"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {h.label}
                {sortKey === h.key && (
                  <span className="ml-1">
                    {sortDir === "desc" ? "\u25BE" : "\u25B4"}
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((m, i) => {
            const typeIcon =
              MEETING_TYPE_ICONS[
                m.meetingType as keyof typeof MEETING_TYPE_ICONS
              ] || "..";

            return (
              <tr
                key={`${m.title}-${i}`}
                className="border-b border-[#1e1e3a] hover:bg-[#0d0d20] transition-colors"
              >
                <td
                  className="px-4 py-3 text-[#e8e8f0] font-medium max-w-[240px] truncate"
                  title={m.title}
                >
                  {m.title}
                </td>
                <td className="px-4 py-3">
                  <span
                    className="text-[#34d399] text-xs"
                    style={{ fontFamily: "var(--font-mono)" }}
                    title={m.meetingType}
                  >
                    {typeIcon}
                  </span>
                </td>
                <td
                  className="px-4 py-3 text-[#e8e8f0]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {m.occurrencesPerMonth}/mo
                </td>
                <td
                  className="px-4 py-3 text-[#34d399]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  $
                  {m.monthlyCost.toLocaleString("en-US", {
                    maximumFractionDigits: 0,
                  })}
                </td>
                <td
                  className={`px-4 py-3 ${getRatingColor(m.currentAvgRating)}`}
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {m.currentAvgRating !== null
                    ? m.currentAvgRating.toFixed(1)
                    : "\u2014"}
                </td>
                <td className="px-4 py-3 text-center">
                  {getTrendDisplay(m.trend)}
                </td>
                <td
                  className="px-4 py-3 text-[#e8e8f0]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {m.couldBeEmailPct}%
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
