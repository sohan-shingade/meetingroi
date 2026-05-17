"use client";

import { useState } from "react";

export function ShareReportButton() {
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    setLoading(true);
    try {
      const res = await fetch("/api/report/share", { method: "POST" });
      if (!res.ok) {
        const data = await res.json();
        console.error("Share failed:", data.error);
        return;
      }

      const { url } = await res.json();
      const fullUrl = `${window.location.origin}${url}`;
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error("Share failed:", e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleShare}
      disabled={loading}
      className="border border-[#1e1e3a] text-[#6a6a8a] hover:border-[#34d399] hover:text-[#34d399] rounded-none px-4 py-2 text-xs tracking-widest transition-colors disabled:opacity-50"
      style={{ fontFamily: "var(--font-mono)" }}
    >
      {loading ? "SHARING..." : copied ? "LINK COPIED" : "SHARE"}
    </button>
  );
}
