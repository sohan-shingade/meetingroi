import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-8 w-48 bg-[#161630]" />
      <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 bg-[#161630]" />
        ))}
      </div>
      <Skeleton className="h-[340px] bg-[#161630]" />
    </div>
  );
}
