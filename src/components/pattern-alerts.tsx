"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

interface DetectedPattern {
  type: string;
  severity: "high" | "medium" | "low";
  title: string;
  description: string;
  meetingTitle?: string;
  estimatedMonthlySavings?: number;
  recommendation: string;
}

function getSeverityDot(severity: string) {
  switch (severity) {
    case "high":
      return "bg-red-400";
    case "medium":
      return "bg-yellow-400";
    case "low":
      return "bg-[#5a5a72]";
    default:
      return "bg-[#5a5a72]";
  }
}

export function PatternAlerts() {
  const [patterns, setPatterns] = useState<DetectedPattern[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analytics/patterns", { signal: controller.signal })
      .then((res) => res.json())
      .then((d) => {
        if (Array.isArray(d)) {
          setPatterns(d);
        }
      })
      .catch((e) => {
        if (e.name !== "AbortError") console.error(e);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 bg-[#161630]" />
        ))}
      </div>
    );
  }

  if (patterns.length === 0) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-8 text-center">
        <p
          className="text-[#5a5a72]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          No patterns detected yet. Keep rating your meetings and patterns will
          appear.
        </p>
      </div>
    );
  }

  const visible = expanded ? patterns : patterns.slice(0, 3);

  return (
    <div className="space-y-3">
      {visible.map((pattern, i) => (
        <div
          key={`${pattern.type}-${i}`}
          className="border border-[#1e1e3a] bg-[#0f0f22] p-4 flex gap-4"
        >
          <div className="flex-shrink-0 pt-1">
            <div
              className={`w-2.5 h-2.5 rounded-full ${getSeverityDot(pattern.severity)}`}
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#e8e8f0]">
              {pattern.title}
            </p>
            <p className="text-xs text-[#5a5a72] mt-1">{pattern.description}</p>
            {pattern.estimatedMonthlySavings != null &&
              pattern.estimatedMonthlySavings > 0 && (
                <p
                  className="text-sm text-[#34d399] mt-2"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  ~$
                  {pattern.estimatedMonthlySavings.toLocaleString("en-US", {
                    maximumFractionDigits: 0,
                  })}
                  /mo potential savings
                </p>
              )}
            <p className="text-xs text-[#5a5a72] italic mt-2">
              {pattern.recommendation}
            </p>
          </div>
        </div>
      ))}
      {!expanded && patterns.length > 3 && (
        <button
          onClick={() => setExpanded(true)}
          className="w-full border border-[#1e1e3a] bg-[#0f0f22] py-3 text-xs text-[#5a5a72] hover:text-[#e8e8f0] tracking-widest uppercase transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          SHOW ALL ({patterns.length})
        </button>
      )}
    </div>
  );
}
