import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { weeklyReports } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { WeeklySummary } from "@/components/weekly-summary";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { ReportActions } from "./report-actions";
import Link from "next/link";

async function ReportContent() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const reports = await db
    .select()
    .from(weeklyReports)
    .where(eq(weeklyReports.userId, session.user.id))
    .orderBy(desc(weeklyReports.generatedAt))
    .limit(12);

  if (reports.length === 0) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center space-y-4">
        <p className="text-lg font-semibold">No reports generated yet</p>
        <p className="text-sm text-[#6a6a8a] max-w-md mx-auto">
          Reports are generated automatically every Monday at 8am UTC and sent to your email.
          They include total meeting cost, hours, ratings, and your &quot;could be email&quot; percentage.
        </p>
        <p className="text-xs text-[#5a5a72] mt-4" style={{ fontFamily: "var(--font-mono)" }}>
          Premium users can generate a report now using the button above.
        </p>
      </div>
    );
  }

  const latest = reports[0];
  const topCostly = (latest.topCostlyMeetings as { title: string; cost: number }[]) || [];

  return (
    <div className="space-y-8">
      <WeeklySummary
        report={{
          totalMeetings: latest.totalMeetings || 0,
          totalHours: parseFloat(latest.totalHours || "0"),
          totalCost: parseFloat(latest.totalCost || "0"),
          avgRating: latest.avgRating ? parseFloat(latest.avgRating) : null,
          couldBeEmailCount: latest.couldBeEmailCount || 0,
          pctUnnecessary: latest.pctUnnecessary ? parseFloat(latest.pctUnnecessary) : null,
          topCostlyMeetings: topCostly,
        }}
      />

      {reports.length > 1 && (
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <p className="text-xs text-[#5a5a72] tracking-widest uppercase mb-5" style={{ fontFamily: "var(--font-mono)" }}>
            Previous Reports
          </p>
          <div className="space-y-0">
            {reports.slice(1).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between text-sm py-3 border-b border-[#1e1e3a] last:border-0"
              >
                <span className="text-[#6a6a8a]" style={{ fontFamily: "var(--font-mono)" }}>
                  {r.weekStart}
                </span>
                <div className="flex items-center gap-6" style={{ fontFamily: "var(--font-mono)" }}>
                  <span className="text-[#5a5a72]">{r.totalMeetings} mtg</span>
                  <span className="text-[#34d399] font-semibold">
                    {formatCurrency(parseFloat(r.totalCost || "0"))}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReportPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-6 mb-4">
            <span
              className="text-sm text-[#e8e8f0] border-b-2 border-[#34d399] pb-1"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              WEEKLY
            </span>
            <Link
              href="/dashboard/report/monthly"
              className="text-sm text-[#5a5a72] hover:text-[#e8e8f0] transition-colors pb-1"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              MONTHLY
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Weekly Reports</h1>
          <p className="text-sm text-[#5a5a72] mt-1">Meeting cost summaries, generated every Monday</p>
        </div>
        <Suspense fallback={null}>
          <ReportActions />
        </Suspense>
      </div>
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-64 bg-[#161630]" />
            <Skeleton className="h-48 bg-[#161630]" />
          </div>
        }
      >
        <ReportContent />
      </Suspense>
    </div>
  );
}
