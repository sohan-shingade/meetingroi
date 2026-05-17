export function calculateMeetingCost(
  durationMinutes: number,
  attendeeCount: number,
  hourlyRate: number
): number {
  return (durationMinutes / 60) * attendeeCount * hourlyRate;
}

export function calculateRecurringCost(
  costPerOccurrence: number,
  frequencyPerWeek: number = 1
): { monthly: number; yearly: number } {
  const weekly = costPerOccurrence * frequencyPerWeek;
  return {
    monthly: weekly * 4.33,
    yearly: weekly * 52,
  };
}

export function resolveHourlyRate(
  attendeeEmail: string,
  teamMembers: { email: string; hourlyRate: string | null; departmentRate: string | null }[],
  defaultRate: number
): number {
  const member = teamMembers.find(m => m.email === attendeeEmail);
  if (member?.hourlyRate && parseFloat(member.hourlyRate) > 0) return parseFloat(member.hourlyRate);
  if (member?.departmentRate && parseFloat(member.departmentRate) > 0) return parseFloat(member.departmentRate);
  return defaultRate;
}

export function formatCostBreakdown(
  durationMinutes: number,
  attendeeCount: number,
  hourlyRate: number
): string {
  const cost = calculateMeetingCost(durationMinutes, attendeeCount, hourlyRate);
  return `${durationMinutes} min × ${attendeeCount} people × $${hourlyRate}/hr = $${cost.toFixed(2)}`;
}
