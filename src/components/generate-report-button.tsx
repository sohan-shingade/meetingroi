"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface GenerateReportButtonProps {
  plan: string;
}

export function GenerateReportButton({ plan }: GenerateReportButtonProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const router = useRouter();

  if (plan === "free") return null;

  async function handleGenerate() {
    setStatus("loading");
    try {
      const res = await fetch("/api/report/weekly", { method: "POST" });
      if (!res.ok) throw new Error("Failed to generate report");
      setStatus("success");
      router.refresh();
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2000);
    }
  }

  const label =
    status === "loading"
      ? "GENERATING..."
      : status === "success"
        ? "REPORT GENERATED"
        : status === "error"
          ? "FAILED"
          : "GENERATE REPORT";

  return (
    <button
      onClick={handleGenerate}
      disabled={status === "loading"}
      className="border border-[#34d399] text-[#34d399] hover:bg-[#34d399]/10 rounded-none px-4 py-2 text-xs tracking-widest transition-colors disabled:opacity-50"
      style={{ fontFamily: "var(--font-mono)" }}
    >
      {label}
    </button>
  );
}
