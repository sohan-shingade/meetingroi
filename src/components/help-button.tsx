"use client";

import Link from "next/link";
import { HelpCircle } from "lucide-react";

export function HelpButton() {
  return (
    <Link
      href="/dashboard/guide"
      className="fixed bottom-6 right-6 z-50 h-10 w-10 flex items-center justify-center border border-[#1e1e3a] bg-[#0f0f22] text-[#5a5a72] hover:border-[#34d399] hover:text-[#34d399] transition-colors"
      title="Open guide"
    >
      <HelpCircle className="h-5 w-5" />
    </Link>
  );
}
