"use client";

import { useState, useRef, useEffect } from "react";
import { MinusCircle, X } from "lucide-react";

interface ExcludeDayButtonProps {
  date: string;
  excluded: boolean;
  reason?: string | null;
}

const PRESET_REASONS = ["Holiday", "PTO", "Sick Day", "Conference", "Other"];

export function ExcludeDayButton({ date, excluded: initialExcluded, reason: initialReason }: ExcludeDayButtonProps) {
  const [excluded, setExcluded] = useState(initialExcluded);
  const [reason, setReason] = useState(initialReason ?? null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    if (showDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showDropdown]);

  async function excludeDay(selectedReason: string) {
    setLoading(true);
    setShowDropdown(false);
    try {
      const res = await fetch("/api/tracking/excluded-days", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, reason: selectedReason }),
      });
      if (res.ok) {
        setExcluded(true);
        setReason(selectedReason);
      }
    } finally {
      setLoading(false);
    }
  }

  async function includeDay() {
    setLoading(true);
    try {
      const res = await fetch(`/api/tracking/excluded-days?date=${date}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setExcluded(false);
        setReason(null);
      }
    } finally {
      setLoading(false);
    }
  }

  if (excluded) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span
          className="text-[10px] bg-[#1e1e3a] text-[#e8e8f0] border border-[#1e1e3a] px-2 py-0.5"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          EXCLUDED{reason ? ` — ${reason}` : ""}
        </span>
        <button
          onClick={includeDay}
          disabled={loading}
          className="text-[#5a5a72] hover:text-[#e8e8f0] transition-colors disabled:opacity-50"
          title="Re-include this day"
        >
          <X className="h-3 w-3" />
        </button>
      </span>
    );
  }

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        disabled={loading}
        className="text-[#5a5a72] hover:text-[#34d399] transition-colors disabled:opacity-50"
        title="Exclude this day"
      >
        <MinusCircle className="h-3.5 w-3.5" />
      </button>
      {showDropdown && (
        <div className="absolute left-0 top-full mt-1 z-50 border border-[#1e1e3a] bg-[#0f0f22] shadow-lg min-w-[140px]">
          {PRESET_REASONS.map((r) => (
            <button
              key={r}
              onClick={() => excludeDay(r)}
              className="block w-full text-left px-3 py-1.5 text-xs text-[#e8e8f0] hover:bg-[#1e1e3a] hover:text-[#34d399] transition-colors"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {r}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
