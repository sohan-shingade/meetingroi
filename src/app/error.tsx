"use client";

import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a18]">
      <div className="text-center">
        <p
          className="text-8xl font-bold text-[#161630]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          500
        </p>
        <h1 className="mt-4 text-xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-sm text-[#5a5a72] max-w-md">
          An unexpected error occurred.
        </p>
        <Button
          onClick={reset}
          className="mt-6 bg-transparent border border-[#1e1e3a] text-[#6a6a8a] hover:border-[#34d399] hover:text-[#34d399] rounded-none"
        >
          Try again
        </Button>
      </div>
    </div>
  );
}
