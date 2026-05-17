import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { meetings, ratings } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { verifyRatingToken } from "@/lib/rating-email";
import { z } from "zod/v4";

const ratingSchema = z.object({
  score: z.number().int().min(1).max(5),
  couldBeEmail: z.boolean().optional().default(false),
  hadAgenda: z.boolean().optional(),
  hadActionItems: z.boolean().optional(),
  startedOnTime: z.boolean().optional(),
  participationBalanced: z.boolean().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ meetingId: string }> }
) {
  const { meetingId } = await params;

  // Try token auth first (for email-based rating)
  const token = request.nextUrl.searchParams.get("token");
  const scoreParam = request.nextUrl.searchParams.get("score");
  const couldBeEmailParam = request.nextUrl.searchParams.get("couldBeEmail");

  let userId: string;
  let score: number;
  let couldBeEmail = false;
  let hadAgenda: boolean | undefined;
  let hadActionItems: boolean | undefined;
  let startedOnTime: boolean | undefined;
  let participationBalanced: boolean | undefined;

  if (token && scoreParam) {
    const decoded = verifyRatingToken(token);
    if (!decoded || decoded.meetingId !== meetingId) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }
    userId = decoded.userId;

    // Verify the meeting exists and belongs to this user
    const [meetingCheck] = await db.select({ id: meetings.id }).from(meetings)
      .where(and(eq(meetings.id, meetingId), eq(meetings.userId, userId)));
    if (!meetingCheck) {
      return NextResponse.json({ error: "Meeting not found" }, { status: 404 });
    }

    score = parseInt(scoreParam);
    couldBeEmail = couldBeEmailParam === "true";

    if (score < 1 || score > 5) {
      return NextResponse.json({ error: "Invalid score" }, { status: 400 });
    }
  } else {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    userId = session.user.id;

    const body = await request.json();
    const parsed = ratingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    score = parsed.data.score;
    couldBeEmail = parsed.data.couldBeEmail;
    hadAgenda = parsed.data.hadAgenda;
    hadActionItems = parsed.data.hadActionItems;
    startedOnTime = parsed.data.startedOnTime;
    participationBalanced = parsed.data.participationBalanced;
  }

  // Upsert rating
  const ratingData = {
    score,
    couldBeEmail,
    ratedAt: new Date(),
    ...(hadAgenda !== undefined && { hadAgenda }),
    ...(hadActionItems !== undefined && { hadActionItems }),
    ...(startedOnTime !== undefined && { startedOnTime }),
    ...(participationBalanced !== undefined && { participationBalanced }),
  };

  try {
    await db.insert(ratings).values({ meetingId, userId, ...ratingData });
  } catch {
    // Unique constraint violation — update instead
    await db.update(ratings).set(ratingData)
      .where(and(eq(ratings.meetingId, meetingId), eq(ratings.userId, userId)));
  }

  // If from email link, redirect to a nice page
  if (token) {
    return NextResponse.redirect(
      new URL(`/dashboard/meetings/${meetingId}?rated=${score}`, request.url)
    );
  }

  return NextResponse.json({ success: true, score, couldBeEmail });
}
