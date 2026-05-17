import { Resend } from "resend";

export const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendWeeklyReportEmail(
  to: string,
  report: {
    userName: string;
    totalMeetings: number;
    totalHours: number;
    totalCost: number;
    avgRating: number | null;
    couldBeEmailCount: number;
    topCostlyMeetings: { title: string; cost: number }[];
    weekStart: string;
  }
) {
  const topMeetingsHtml = report.topCostlyMeetings
    .map(
      (m) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #eee">${m.title}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right;font-weight:bold">$${m.cost.toFixed(0)}</td></tr>`
    )
    .join("");

  await resend.emails.send({
    from: "MeetingROI <reports@meetingroi.com>",
    to,
    subject: `Your meetings cost $${report.totalCost.toFixed(0)} last week`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h1 style="color:#0f172a">Weekly Meeting Report</h1>
        <p>Hi ${report.userName},</p>
        <p>Here's your meeting cost report for the week of ${report.weekStart}:</p>

        <div style="display:flex;gap:16px;margin:24px 0">
          <div style="flex:1;background:#f8fafc;padding:16px;border-radius:8px;text-align:center">
            <div style="font-size:28px;font-weight:bold;color:#0f172a">${report.totalMeetings}</div>
            <div style="font-size:13px;color:#64748b">Meetings</div>
          </div>
          <div style="flex:1;background:#f8fafc;padding:16px;border-radius:8px;text-align:center">
            <div style="font-size:28px;font-weight:bold;color:#0f172a">${report.totalHours.toFixed(1)}h</div>
            <div style="font-size:13px;color:#64748b">Hours</div>
          </div>
          <div style="flex:1;background:#fef2f2;padding:16px;border-radius:8px;text-align:center">
            <div style="font-size:28px;font-weight:bold;color:#dc2626">$${report.totalCost.toFixed(0)}</div>
            <div style="font-size:13px;color:#64748b">Total Cost</div>
          </div>
          <div style="flex:1;background:#f8fafc;padding:16px;border-radius:8px;text-align:center">
            <div style="font-size:28px;font-weight:bold;color:#0f172a">${report.couldBeEmailCount}</div>
            <div style="font-size:13px;color:#64748b">Could Be Email</div>
          </div>
        </div>

        ${
          report.topCostlyMeetings.length > 0
            ? `
        <h3 style="color:#0f172a">Most Expensive Meetings</h3>
        <table style="width:100%;border-collapse:collapse">${topMeetingsHtml}</table>
        `
            : ""
        }

        <p style="margin-top:24px;color:#64748b;font-size:13px">
          <a href="${process.env.NEXTAUTH_URL}/dashboard/report" style="color:#2563eb">View full report</a> |
          <a href="${process.env.NEXTAUTH_URL}/dashboard/settings" style="color:#2563eb">Settings</a>
        </p>
      </div>
    `,
  });
}
