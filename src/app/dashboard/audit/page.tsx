import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { RecurringAuditTable } from "@/components/recurring-audit-table";

function AuditSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-64 bg-[#161630]" />
      <Skeleton className="h-4 w-80 bg-[#161630]" />
      <Skeleton className="h-[400px] bg-[#161630]" />
    </div>
  );
}

function AuditContent() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Recurring Meeting Audit
        </h1>
        <p className="text-sm text-[#5a5a72] mt-1">
          Identify costly recurring meetings that could be cut or replaced
        </p>
      </div>
      <RecurringAuditTable />
    </div>
  );
}

export default function AuditPage() {
  return (
    <Suspense fallback={<AuditSkeleton />}>
      <AuditContent />
    </Suspense>
  );
}
