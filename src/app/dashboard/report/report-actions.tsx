import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { GenerateReportButton } from "@/components/generate-report-button";
import { ExportButton } from "@/components/export-button";
import { ShareReportButton } from "@/components/share-report-button";

export async function ReportActions() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const userRows = await db
    .select({ plan: users.plan })
    .from(users)
    .where(eq(users.id, session.user.id));

  const currentUser = userRows[0];
  if (!currentUser) return null;

  return (
    <div className="flex items-center gap-3">
      <GenerateReportButton plan={currentUser.plan || "free"} />
      <ExportButton type="reports" />
      <ShareReportButton />
    </div>
  );
}
