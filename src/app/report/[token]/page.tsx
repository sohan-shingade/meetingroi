import Link from "next/link";
import jwt from "jsonwebtoken";
import { formatCurrency } from "@/lib/utils";

const JWT_SECRET = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;

interface ReportData {
  totalMeetings: number;
  totalHours: number;
  totalCost: number;
  avgRating: number | null;
  couldBeEmailCount: number;
  pctUnnecessary: number | null;
  topCostlyMeetings: { title: string; cost: number }[];
  weekStart: string;
  generatedAt: string;
}

export default async function SharedReportPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let reportData: ReportData | null = null;

  if (!JWT_SECRET) {
    // Server misconfiguration — cannot verify tokens
  } else {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as {
        reportData: ReportData;
      };
      reportData = decoded.reportData;
    } catch {
      // Invalid or expired token
    }
  }

  if (!reportData) {
    return (
      <div className="min-h-screen bg-[#0a0a18] text-[#e8e8f0] flex flex-col">
        <header className="border-b border-[#1e1e3a] px-6 h-16 flex items-center">
          <Link
            href="/"
            className="text-sm font-semibold tracking-wider"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            M/ROI
          </Link>
        </header>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4 max-w-md px-6">
            <p
              className="text-lg font-semibold"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              LINK EXPIRED
            </p>
            <p className="text-sm text-[#6a6a8a]">
              This report link has expired or is invalid. Shared reports are
              available for 7 days after creation.
            </p>
            <Link
              href="/"
              className="inline-block border border-[#34d399] text-[#34d399] px-6 py-2 text-xs tracking-widest hover:bg-[#34d399]/10 transition-colors mt-4"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              GO HOME
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a18] text-[#e8e8f0] flex flex-col">
      {/* Header */}
      <header className="border-b border-[#1e1e3a] px-6 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="text-sm font-semibold tracking-wider"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          M/ROI
        </Link>
        <span
          className="text-xs text-[#5a5a72] tracking-widest"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          SHARED REPORT
        </span>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-12 space-y-8">
        <div>
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Week of {reportData.weekStart}
          </p>
          <h1
            className="text-3xl font-bold mt-2"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Meeting Cost Report
          </h1>
        </div>

        {/* Summary grid */}
        <div className="border border-[#1e1e3a] bg-[#0f0f22]">
          <div className="p-6">
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
              <div>
                <p
                  className="text-xs text-[#5a5a72]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  MEETINGS
                </p>
                <p
                  className="text-3xl font-bold mt-1"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {reportData.totalMeetings}
                </p>
              </div>
              <div>
                <p
                  className="text-xs text-[#5a5a72]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  HOURS
                </p>
                <p
                  className="text-3xl font-bold mt-1"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {reportData.totalHours.toFixed(1)}
                </p>
              </div>
              <div>
                <p
                  className="text-xs text-[#5a5a72]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  TOTAL COST
                </p>
                <p
                  className="text-3xl font-bold text-[#34d399] mt-1"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {formatCurrency(reportData.totalCost)}
                </p>
              </div>
              <div>
                <p
                  className="text-xs text-[#5a5a72]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  AVG RATING
                </p>
                <p
                  className="text-3xl font-bold mt-1"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {reportData.avgRating?.toFixed(1) ?? "\u2014"}
                </p>
              </div>
            </div>
          </div>

          {reportData.couldBeEmailCount > 0 && (
            <div className="border-t border-[#1e1e3a] px-6 py-4 bg-amber-500/5">
              <p
                className="text-sm text-amber-400"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {reportData.couldBeEmailCount} meetings could have been an email
                {reportData.pctUnnecessary != null &&
                  ` (${reportData.pctUnnecessary.toFixed(0)}%)`}
              </p>
            </div>
          )}

          {reportData.topCostlyMeetings.length > 0 && (
            <div className="border-t border-[#1e1e3a] p-6">
              <p
                className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                Most Expensive
              </p>
              <div className="space-y-0">
                {reportData.topCostlyMeetings.map(
                  (m: { title: string; cost: number }, i: number) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-sm py-2 border-b border-[#1e1e3a] last:border-0"
                    >
                      <span className="truncate text-[#6a6a8a]">
                        {m.title}
                      </span>
                      <span
                        className="font-semibold text-[#34d399] shrink-0 ml-4"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {formatCurrency(m.cost)}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div
          className="text-[#1e1e3a] text-[10px] select-none overflow-hidden"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {"\u2550".repeat(120)}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1e1e3a] py-8 px-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <p
            className="text-xs text-[#5a5a72]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Generated by{" "}
            <Link
              href="/"
              className="text-[#34d399] hover:underline"
            >
              MeetingROI
            </Link>
          </p>
          <p
            className="text-xs text-[#5a5a72]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {new Date(reportData.generatedAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </p>
        </div>
      </footer>
    </div>
  );
}
