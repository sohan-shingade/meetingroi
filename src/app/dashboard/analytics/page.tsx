import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { BenchmarkChart } from "@/components/benchmark-chart";

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48 bg-[#161630]" />
      <Skeleton className="h-4 w-64 bg-[#161630]" />
      <Skeleton className="h-[300px] bg-[#161630]" />
      <Skeleton className="h-[200px] bg-[#161630]" />
    </div>
  );
}

function AnalyticsContent() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-[#5a5a72] mt-1">
          Team performance benchmarks
        </p>
      </div>
      <BenchmarkChart />
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<AnalyticsSkeleton />}>
      <AnalyticsContent />
    </Suspense>
  );
}
