"use client";

import { useState } from "react";

interface ExportButtonProps {
  type: "meetings" | "reports";
  from?: string;
  to?: string;
}

export function ExportButton({ type, from, to }: ExportButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handleExport() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ type });
      if (from) params.set("from", from);
      if (to) params.set("to", to);

      const response = await fetch(`/api/export/csv?${params.toString()}`);
      if (!response.ok) throw new Error("Export failed");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `meetingroi-${type}-export.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch {
      console.error("Export failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      className="border border-[#1e1e3a] text-[#6a6a8a] hover:border-[#34d399] hover:text-[#34d399] rounded-none px-4 py-2 text-xs tracking-widest transition-colors disabled:opacity-50"
      style={{ fontFamily: "var(--font-mono)" }}
    >
      {loading ? "EXPORTING..." : "EXPORT CSV"}
    </button>
  );
}
