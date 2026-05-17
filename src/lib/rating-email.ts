import jwt from "jsonwebtoken";
import { resend } from "./resend";

const SECRET = process.env.NEXTAUTH_SECRET!;

export function generateRatingToken(
  meetingId: string,
  userId: string
): string {
  return jwt.sign({ meetingId, userId }, SECRET, { expiresIn: "7d" });
}

export function verifyRatingToken(
  token: string
): { meetingId: string; userId: string } | null {
  try {
    return jwt.verify(token, SECRET) as { meetingId: string; userId: string };
  } catch {
    return null;
  }
}

export async function sendRatingEmail(
  to: string,
  meeting: {
    id: string;
    title: string;
    cost: number;
    durationMinutes: number;
    attendeeCount: number;
  },
  userId: string
) {
  const token = generateRatingToken(meeting.id, userId);
  const baseUrl = process.env.NEXTAUTH_URL;

  if (!baseUrl) {
    throw new Error("NEXTAUTH_URL is not configured");
  }

  const starButtons = [1, 2, 3, 4, 5]
    .map(
      (score) =>
        `<a href="${baseUrl}/api/rate/${meeting.id}?score=${score}&token=${token}" style="display:inline-block;width:48px;height:48px;line-height:48px;text-align:center;background:${score <= 2 ? "#fef2f2" : score <= 3 ? "#fefce8" : "#f0fdf4"};border-radius:8px;text-decoration:none;font-size:24px;margin:0 4px">${score <= 2 ? "😞" : score === 3 ? "😐" : score === 4 ? "😊" : "🤩"}</a>`
    )
    .join("");

  await resend.emails.send({
    from: "MeetingROI <ratings@meetingroi.com>",
    to,
    subject: `Rate: ${meeting.title} ($${meeting.cost.toFixed(0)})`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;text-align:center">
        <h2 style="color:#0f172a;margin-bottom:4px">${meeting.title}</h2>
        <p style="color:#64748b;margin-top:0">
          ${meeting.durationMinutes} min · ${meeting.attendeeCount} people · <strong>$${meeting.cost.toFixed(0)}</strong>
        </p>

        <p style="font-size:15px;color:#334155">Was this meeting useful?</p>

        <div style="margin:20px 0">${starButtons}</div>

        <a href="${baseUrl}/api/rate/${meeting.id}?score=1&couldBeEmail=true&token=${token}"
           style="display:inline-block;padding:10px 20px;background:#fef3c7;color:#92400e;border-radius:6px;text-decoration:none;font-size:14px">
          📧 Could've been an email
        </a>

        <p style="margin-top:24px;font-size:12px;color:#94a3b8">
          Sent by MeetingROI · <a href="${baseUrl}" style="color:#64748b">Unsubscribe</a>
        </p>
      </div>
    `,
  });
}
