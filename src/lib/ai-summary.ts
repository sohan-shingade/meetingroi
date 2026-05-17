export interface MeetingSummary {
  summary: string;
  keyDecisions: string[];
  suggestedActionItems: string[];
}

export async function generateMeetingSummary(
  meetingTitle: string,
  attendeeCount: number,
  durationMinutes: number,
  notes?: string
): Promise<MeetingSummary> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      summary: "AI summaries require an Anthropic API key. Add ANTHROPIC_API_KEY to your environment variables.",
      keyDecisions: [],
      suggestedActionItems: [],
    };
  }

  const prompt = `Summarize this meeting concisely:
Title: ${meetingTitle}
Attendees: ${attendeeCount}
Duration: ${durationMinutes} minutes
${notes ? `Notes: ${notes}` : "No notes provided."}

Respond in JSON format: { "summary": "...", "keyDecisions": ["..."], "suggestedActionItems": ["..."] }`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 500,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) throw new Error("API call failed");
    const data = await response.json();
    const text = data.content?.[0]?.text || "";
    return JSON.parse(text);
  } catch {
    return {
      summary: "Failed to generate summary. Please try again.",
      keyDecisions: [],
      suggestedActionItems: [],
    };
  }
}
