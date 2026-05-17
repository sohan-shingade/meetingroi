"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SettingsForm({
  userId,
  currentRate,
}: {
  userId: string;
  currentRate: string;
}) {
  const [rate, setRate] = useState(currentRate);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hourlyRate: parseFloat(rate) }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-end gap-4">
      <div className="flex-1">
        <label
          htmlFor="hourlyRate"
          className="text-xs text-[#5a5a72] mb-1.5 block"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          $/hour
        </label>
        <Input
          id="hourlyRate"
          type="number"
          min="1"
          step="1"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          disabled={saving}
          className="bg-[#0a0a18] border-[#1e1e3a] text-[#e8e8f0] rounded-none focus:border-[#34d399] focus:ring-[#34d399]"
          style={{ fontFamily: "var(--font-mono)" }}
        />
      </div>
      <Button
        onClick={handleSave}
        disabled={saving}
        className="bg-[#34d399] hover:bg-[#2bc48a] text-[#0a0a18] font-semibold rounded-none"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {saved ? "SAVED" : saving ? "..." : "SAVE"}
      </Button>
    </div>
  );
}
