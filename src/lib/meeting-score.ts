export function calculateMeetingScore(rating: {
  score: number;
  hadAgenda?: boolean | null;
  hadActionItems?: boolean | null;
  startedOnTime?: boolean | null;
  participationBalanced?: boolean | null;
}): { score: number; grade: string } {
  // Base: star rating contributes 40% (1-5 stars -> 8-40 points)
  let total = (rating.score / 5) * 40;
  // Each factor contributes 15% (0 or 15 points)
  if (rating.hadAgenda) total += 15;
  if (rating.hadActionItems) total += 15;
  if (rating.startedOnTime) total += 15;
  if (rating.participationBalanced) total += 15;

  const score = Math.round(total);
  const grade =
    score >= 85
      ? "A"
      : score >= 70
        ? "B"
        : score >= 55
          ? "C"
          : score >= 40
            ? "D"
            : "F";
  return { score, grade };
}
