import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { weeklyReports } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;

export async function POST() {
  if (!JWT_SECRET) {
    return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get the latest weekly report for this user
  const reports = await db
    .select()
    .from(weeklyReports)
    .where(eq(weeklyReports.userId, session.user.id))
    .orderBy(desc(weeklyReports.generatedAt))
    .limit(1);

  if (reports.length === 0) {
    return NextResponse.json(
      { error: "No reports found. Generate a report first." },
      { status: 404 }
    );
  }

  const latest = reports[0];
  const topCostly = (latest.topCostlyMeetings as { title: string; cost: number }[]) || [];

  const reportData = {
    totalMeetings: latest.totalMeetings || 0,
    totalHours: parseFloat(latest.totalHours || "0"),
    totalCost: parseFloat(latest.totalCost || "0"),
    avgRating: latest.avgRating ? parseFloat(latest.avgRating) : null,
    couldBeEmailCount: latest.couldBeEmailCount || 0,
    pctUnnecessary: latest.pctUnnecessary ? parseFloat(latest.pctUnnecessary) : null,
    topCostlyMeetings: topCostly,
    weekStart: latest.weekStart,
    generatedAt: latest.generatedAt.toISOString(),
  };

  const token = jwt.sign(
    { reportData, shareId: crypto.randomUUID() },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

  const url = `/report/${token}`;

  return NextResponse.json({ token, url });
}

export async function GET(request: NextRequest) {
  if (!JWT_SECRET) {
    return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token required" }, { status: 400 });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      reportData: {
        totalMeetings: number;
        totalHours: number;
        totalCost: number;
        avgRating: number | null;
        couldBeEmailCount: number;
        pctUnnecessary: number | null;
        topCostlyMeetings: { title: string; cost: number }[];
        weekStart: string;
        generatedAt: string;
      };
    };

    return NextResponse.json(decoded.reportData);
  } catch {
    return NextResponse.json(
      { error: "Invalid or expired token" },
      { status: 401 }
    );
  }
}
