import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { RecommendationList } from "@/components/recommendation-list";

function RecommendationsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-24 bg-[#161630]" />
      <Skeleton className="h-20 bg-[#161630]" />
      <Skeleton className="h-20 bg-[#161630]" />
      <Skeleton className="h-20 bg-[#161630]" />
      <Skeleton className="h-20 bg-[#161630]" />
    </div>
  );
}

export default function RecommendationsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Recommendations</h1>
        <p className="text-sm text-[#5a5a72] mt-1">
          Dollar-quantified actions to optimize your meeting spend
        </p>
      </div>
      <Suspense fallback={<RecommendationsSkeleton />}>
        <RecommendationList />
      </Suspense>
    </div>
  );
}
