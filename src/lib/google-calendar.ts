import { google, calendar_v3 } from "googleapis";
import { db } from "@/lib/db";
import { meetings, users } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { calculateMeetingCost } from "./cost-calculator";
import { classifyMeeting } from "./meeting-classifier";

function getOAuth2Client(accessToken: string, refreshToken: string) {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  return oauth2Client;
}

export async function syncCalendarEvents(userId: string) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user?.googleAccessToken || !user?.googleRefreshToken) {
    throw new Error("No Google tokens found for user");
  }

  const oauth2Client = getOAuth2Client(
    user.googleAccessToken,
    user.googleRefreshToken
  );

  // Handle token refresh
  oauth2Client.on("tokens", async (tokens) => {
    if (tokens.access_token) {
      await db
        .update(users)
        .set({ googleAccessToken: tokens.access_token })
        .where(eq(users.id, userId));
    }
  });

  const calendar = google.calendar({ version: "v3", auth: oauth2Client });

  const now = new Date();
  // Use syncStartDate if set, otherwise default to 30 days back
  const past30Days = user.syncStartDate
    ? new Date(user.syncStartDate)
    : new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  // Read sync preferences
  const syncCalendarIds = user.syncCalendarIds;
  const syncMinAttendees = user.syncMinAttendees ?? 2;
  const syncSkipAllDay = user.syncSkipAllDay ?? true;
  const syncSkipKeywords = user.syncSkipKeywords ?? [];

  // Determine which calendar IDs to fetch from
  const calendarIds =
    syncCalendarIds && syncCalendarIds.length > 0
      ? syncCalendarIds
      : ["primary"];

  // Fetch events from all selected calendars
  const allEvents: calendar_v3.Schema$Event[] = [];

  for (const calId of calendarIds) {
    try {
      const response = await calendar.events.list({
        calendarId: calId,
        timeMin: past30Days.toISOString(),
        timeMax: next7Days.toISOString(),
        singleEvents: true,
        orderBy: "startTime",
        maxResults: 500,
      });
      const items = response.data.items || [];
      allEvents.push(...items);
    } catch (err) {
      // If a specific calendar fails (e.g. deleted), skip it and continue
      console.error(`Failed to fetch events from calendar ${calId}:`, err);
    }
  }

  const hourlyRate = parseFloat(user.hourlyRate || "75");
  let synced = 0;
  let totalFetched = allEvents.length;

  for (const event of allEvents) {
    if (!event.id) continue;

    // Skip all-day events explicitly: all-day events have start.date but no start.dateTime
    if (syncSkipAllDay && !event.start?.dateTime) continue;

    // Must have dateTime for start and end to compute duration
    if (!event.start?.dateTime || !event.end?.dateTime) continue;

    // Skip events whose title matches any skip keyword (case-insensitive)
    if (syncSkipKeywords.length > 0 && event.summary) {
      const titleLower = event.summary.toLowerCase();
      const shouldSkip = syncSkipKeywords.some((keyword) =>
        titleLower.includes(keyword.toLowerCase())
      );
      if (shouldSkip) continue;
    }

    const attendeeCount = Math.max(event.attendees?.length || 0, 1);

    // Skip if attendee count is below minimum
    if (attendeeCount < syncMinAttendees) continue;

    const startTime = new Date(event.start.dateTime);
    const endTime = new Date(event.end.dateTime);
    const durationMinutes = Math.round(
      (endTime.getTime() - startTime.getTime()) / 60000
    );
    const attendeeEmails =
      event.attendees?.map((a) => a.email || "").filter(Boolean) || [];
    const estimatedCost = calculateMeetingCost(
      durationMinutes,
      attendeeCount,
      hourlyRate
    );

    const meetingType = classifyMeeting({
      title: event.summary || null,
      attendeeCount,
      attendeeEmails,
      durationMinutes,
      isRecurring: !!event.recurringEventId,
      organizerEmail: event.organizer?.email || null,
    });

    // Check if meeting already exists
    const existing = await db
      .select()
      .from(meetings)
      .where(
        and(
          eq(meetings.googleEventId, event.id),
          eq(meetings.userId, userId)
        )
      );

    if (existing.length > 0) {
      await db
        .update(meetings)
        .set({
          title: event.summary || "Untitled",
          startTime,
          endTime,
          durationMinutes,
          attendeeCount,
          attendeeEmails,
          isRecurring: !!event.recurringEventId,
          organizerEmail: event.organizer?.email || null,
          estimatedCost: estimatedCost.toFixed(2),
          meetingType,
        })
        .where(eq(meetings.id, existing[0].id));
    } else {
      await db.insert(meetings).values({
        googleEventId: event.id,
        userId,
        title: event.summary || "Untitled",
        startTime,
        endTime,
        durationMinutes,
        attendeeCount,
        attendeeEmails,
        isRecurring: !!event.recurringEventId,
        organizerEmail: event.organizer?.email || null,
        estimatedCost: estimatedCost.toFixed(2),
        meetingType,
      });
    }
    synced++;
  }

  return { synced, total: totalFetched };
}
