"use client";

import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-md mx-auto mt-20 border border-[#1e1e3a] bg-[#0f0f22] p-8 text-center">
      <p
        className="text-4xl text-[#161630] mb-4"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        ERR
      </p>
      <h2 className="text-lg font-semibold">Something went wrong</h2>
      <p className="text-sm text-[#5a5a72] mt-1 mb-6">
        {error.message || "An unexpected error occurred"}
      </p>
      <Button
        onClick={reset}
        className="bg-[#34d399] hover:bg-[#2bc48a] text-[#0a0a18] font-semibold rounded-none"
      >
        Try again
      </Button>
    </div>
  );
}
