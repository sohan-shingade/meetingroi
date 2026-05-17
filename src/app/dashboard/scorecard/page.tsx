import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ScorecardTable } from "@/components/scorecard-table";

function ScorecardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48 bg-[#161630]" />
      <Skeleton className="h-4 w-80 bg-[#161630]" />
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-12 bg-[#161630]" />
      ))}
    </div>
  );
}

export default function ScorecardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Recurring Scorecard
        </h1>
        <p className="text-sm text-[#5a5a72] mt-1">
          Track how your recurring meetings perform over time
        </p>
      </div>
      <Suspense fallback={<ScorecardSkeleton />}>
        <ScorecardTable />
      </Suspense>
    </div>
  );
}
