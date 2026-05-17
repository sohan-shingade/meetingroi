"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function AnonymousToggle({
  userId,
  initialValue,
}: {
  userId: string;
  initialValue: boolean;
}) {
  const [isAnonymous, setIsAnonymous] = useState(initialValue);
  const [saving, setSaving] = useState(false);

  const handleToggle = async () => {
    setSaving(true);
    const newValue = !isAnonymous;
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAnonymousRating: newValue }),
      });
      if (res.ok) {
        setIsAnonymous(newValue);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-[#e8e8f0]" style={{ fontFamily: "var(--font-mono)" }}>
          Make my ratings anonymous to team admins
        </p>
        <p className="text-xs text-[#5a5a72] mt-1">
          Your ratings will still be counted in team averages but your name won&apos;t be shown.
        </p>
      </div>
      <Button
        onClick={handleToggle}
        disabled={saving}
        className={`rounded-none font-semibold min-w-[80px] ${
          isAnonymous
            ? "bg-[#34d399] hover:bg-[#2bc48a] text-[#0a0a18]"
            : "bg-transparent border border-[#1e1e3a] text-[#5a5a72] hover:border-[#34d399] hover:text-[#34d399]"
        }`}
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {saving ? "..." : isAnonymous ? "ON" : "OFF"}
      </Button>
    </div>
  );
}
