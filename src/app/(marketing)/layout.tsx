import Link from "next/link";
import { AsciiCursorTrail } from "@/components/ascii-cursor-trail";
import { auth } from "@/lib/auth";

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const isLoggedIn = !!session?.user;

  return (
    <div className="min-h-screen bg-[#0a0a18] text-[#e8e8f0]">
      <AsciiCursorTrail />
      <header className="fixed top-0 left-0 right-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-16 px-6">
          <Link
            href="/"
            className="text-sm font-semibold tracking-wider"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            M/ROI
          </Link>
          <nav
            className="flex items-center gap-8 text-xs tracking-wide"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            <Link
              href="/how-it-works"
              className="text-[#6a6a8a] hover:text-[#e8e8f0] transition-colors"
            >
              GUIDE
            </Link>
            <Link
              href="/pricing"
              className="text-[#6a6a8a] hover:text-[#e8e8f0] transition-colors"
            >
              PRICING
            </Link>
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="text-[#34d399] border-[#34d399] transition-colors border px-4 py-2 hover:bg-[#34d399]/10"
              >
                DASHBOARD
              </Link>
            ) : (
              <Link
                href="/login"
                className="text-[#6a6a8a] hover:text-[#e8e8f0] transition-colors border border-[#1e1e3a] px-4 py-2 hover:border-[#34d399] hover:text-[#34d399]"
              >
                SIGN IN
              </Link>
            )}
          </nav>
        </div>
      </header>
      {children}
    </div>
  );
}
