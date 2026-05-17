"use client";

import { useState } from "react";
import { X, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface DismissButtonProps {
  meetingId: string;
  dismissed: boolean;
}

export function DismissButton({ meetingId, dismissed: initial }: DismissButtonProps) {
  const [dismissed, setDismissed] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const toggle = async () => {
    setLoading(true);
    const newValue = !dismissed;
    setDismissed(newValue);

    try {
      const res = await fetch("/api/meetings/dismiss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingId, dismissed: newValue }),
      });
      if (!res.ok) {
        setDismissed(!newValue);
        setError(true);
        setTimeout(() => setError(false), 2000);
      }
    } catch {
      setDismissed(!newValue);
      setError(true);
      setTimeout(() => setError(false), 2000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={toggle}
      disabled={loading}
      title={dismissed ? "Restore as meeting" : "Not a meeting — exclude from cost calculations"}
      className={cn(
        "p-1.5 transition-colors",
        error
          ? "text-red-400 border border-red-400"
          : dismissed
            ? "text-[#34d399] hover:text-[#2bc48a]"
            : "text-[#2a2a45] hover:text-[#5a5a72]"
      )}
    >
      {dismissed ? <Undo2 className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
    </button>
  );
}
