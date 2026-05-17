"use client";

import { cn } from "@/lib/utils";

interface MeetingScoreBadgeProps {
  grade: string;
  score: number;
}

const gradeColors: Record<string, string> = {
  A: "border-[#34d399] text-[#34d399] bg-[#34d399]/10",
  B: "border-green-500 text-green-500 bg-green-500/10",
  C: "border-yellow-400 text-yellow-400 bg-yellow-400/10",
  D: "border-orange-400 text-orange-400 bg-orange-400/10",
  F: "border-red-500 text-red-500 bg-red-500/10",
};

export function MeetingScoreBadge({ grade, score }: MeetingScoreBadgeProps) {
  return (
    <span
      title={`Effectiveness score: ${score}/100`}
      className={cn(
        "inline-flex items-center justify-center w-7 h-7 text-xs font-bold border rounded",
        gradeColors[grade] || gradeColors.F
      )}
      style={{ fontFamily: "var(--font-mono)" }}
    >
      {grade}
    </span>
  );
}
