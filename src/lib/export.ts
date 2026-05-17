import { format } from "date-fns";

interface MeetingExport {
  startTime: Date;
  title: string | null;
  durationMinutes: number;
  attendeeCount: number;
  estimatedCost: string | null;
  meetingType?: string | null;
  rating?: { score: number; couldBeEmail: boolean | null } | null;
}

interface ReportExport {
  weekStart: string;
  totalMeetings: number | null;
  totalHours: string | null;
  totalCost: string | null;
  avgRating: string | null;
  couldBeEmailCount: number | null;
}

function escapeCsvField(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function generateMeetingsCsv(meetings: MeetingExport[]): string {
  const headers = [
    "Date",
    "Title",
    "Type",
    "Duration (min)",
    "Attendees",
    "Cost ($)",
    "Rating",
    "Could Be Email",
  ];

  const rows = meetings.map((m) => [
    format(m.startTime, "yyyy-MM-dd HH:mm"),
    escapeCsvField(m.title || "Untitled"),
    escapeCsvField(m.meetingType || "unclassified"),
    m.durationMinutes.toString(),
    m.attendeeCount.toString(),
    parseFloat(m.estimatedCost || "0").toFixed(2),
    m.rating?.score?.toString() || "",
    m.rating?.couldBeEmail != null ? (m.rating.couldBeEmail ? "Yes" : "No") : "",
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

export function generateReportsCsv(reports: ReportExport[]): string {
  const headers = [
    "Week Start",
    "Meetings",
    "Hours",
    "Cost ($)",
    "Avg Rating",
    "Could Be Email Count",
  ];

  const rows = reports.map((r) => [
    r.weekStart,
    (r.totalMeetings || 0).toString(),
    parseFloat(r.totalHours || "0").toFixed(1),
    parseFloat(r.totalCost || "0").toFixed(2),
    r.avgRating ? parseFloat(r.avgRating).toFixed(2) : "",
    (r.couldBeEmailCount || 0).toString(),
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}
