"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

export function SyncButton() {
  const [syncing, setSyncing] = useState(false);
  const router = useRouter();

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Button
      onClick={handleSync}
      disabled={syncing}
      className="bg-transparent border border-[#1e1e3a] text-[#6a6a8a] hover:border-[#34d399] hover:text-[#34d399] rounded-none"
      style={{ fontFamily: "var(--font-mono)" }}
    >
      <RefreshCw className={`h-3.5 w-3.5 mr-2 ${syncing ? "animate-spin" : ""}`} />
      {syncing ? "SYNCING..." : "SYNC"}
    </Button>
  );
}
