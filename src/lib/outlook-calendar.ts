// Scaffold for future Outlook/Microsoft 365 calendar support
// Mirrors the google-calendar.ts interface

export async function syncOutlookEvents(userId: string): Promise<{ synced: number; total: number }> {
  throw new Error("Outlook calendar sync is not yet available. Coming soon.");
}
