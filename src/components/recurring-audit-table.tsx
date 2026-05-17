"use client";

import { useEffect, useState } from "react";

interface AuditEntry {
  title: string;
  occurrences: number;
  totalCost: number;
  monthlyCost: number;
  yearlyCost: number;
  avgRating: number | null;
  couldBeEmailPct: number;
  flagged: boolean;
  flagReason: string | null;
}

function StatusBadge({ entry }: { entry: AuditEntry }) {
  if (!entry.flagged) {
    return (
      <span
        className="inline-flex items-center px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase border border-[#34d399]/30 text-[#34d399] bg-[#34d399]/10"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        OK
      </span>
    );
  }

  // Determine severity: CUT if both flags, REVIEW if one
  const isCut =
    entry.avgRating !== null &&
    entry.avgRating < 3 &&
    entry.couldBeEmailPct > 50;

  if (isCut) {
    return (
      <span
        className="inline-flex items-center px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase border border-red-500/30 text-red-400 bg-red-500/10"
        style={{ fontFamily: "var(--font-mono)" }}
        title={entry.flagReason || undefined}
      >
        CUT
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase border border-yellow-500/30 text-yellow-400 bg-yellow-500/10"
      style={{ fontFamily: "var(--font-mono)" }}
      title={entry.flagReason || undefined}
    >
      REVIEW
    </span>
  );
}

export function RecurringAuditTable() {
  const [data, setData] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics/recurring-audit")
      .then((res) => res.json())
      .then((d) => setData(d.audits || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <div className="animate-pulse space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 bg-[#161630] rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center space-y-4">
        <p className="text-lg font-semibold">No recurring meetings found</p>
        <p className="text-sm text-[#6a6a8a] max-w-md mx-auto">
          Once you sync your calendar, recurring meetings from the past 30 days will be audited here.
          We&apos;ll flag costly meetings with low ratings that could be cut or replaced with async updates.
        </p>
        <a
          href="/dashboard"
          className="inline-block px-6 py-2.5 border border-[#34d399] text-[#34d399] text-xs font-bold tracking-wider uppercase rounded-none hover:bg-[#34d399]/10 transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          GO TO DASHBOARD
        </a>
      </div>
    );
  }

  const headers = [
    "Title",
    "Occurrences/mo",
    "Monthly Cost",
    "Yearly Cost",
    "Avg Rating",
    "Email %",
    "Status",
  ];

  return (
    <div className="border border-[#1e1e3a] bg-[#0f0f22] overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-[#1e1e3a]">
            {headers.map((header) => (
              <th
                key={header}
                className="px-4 py-3 text-left text-[10px] text-[#5a5a72] tracking-widest uppercase whitespace-nowrap"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((entry, i) => (
            <tr
              key={i}
              className="border-b border-[#1e1e3a]/50 hover:bg-[#161630] transition-colors"
            >
              <td
                className="px-4 py-3 text-sm text-[#e8e8f0] max-w-[240px] truncate"
                style={{ fontFamily: "var(--font-mono)" }}
                title={entry.title}
              >
                {entry.title}
              </td>
              <td
                className="px-4 py-3 text-sm text-[#6a6a8a] text-center"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {entry.occurrences}
              </td>
              <td
                className="px-4 py-3 text-sm text-[#34d399] font-semibold"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                $
                {entry.monthlyCost.toLocaleString("en-US", {
                  maximumFractionDigits: 0,
                })}
              </td>
              <td
                className="px-4 py-3 text-sm text-[#34d399] font-semibold"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                $
                {entry.yearlyCost.toLocaleString("en-US", {
                  maximumFractionDigits: 0,
                })}
              </td>
              <td
                className="px-4 py-3 text-sm text-[#6a6a8a]"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {entry.avgRating !== null ? entry.avgRating.toFixed(1) : "\u2014"}
              </td>
              <td
                className="px-4 py-3 text-sm text-[#6a6a8a]"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {entry.couldBeEmailPct.toFixed(0)}%
              </td>
              <td className="px-4 py-3">
                <StatusBadge entry={entry} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
