"use client";

import { useState } from "react";
import { Star, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface EffectivenessFactors {
  hadAgenda: boolean;
  hadActionItems: boolean;
  startedOnTime: boolean;
  participationBalanced: boolean;
}

const factorButtons: { key: keyof EffectivenessFactors; label: string }[] = [
  { key: "hadAgenda", label: "Agenda" },
  { key: "hadActionItems", label: "Action Items" },
  { key: "startedOnTime", label: "On Time" },
  { key: "participationBalanced", label: "Balanced" },
];

interface RatingStarsProps {
  meetingId: string;
  currentRating?: number;
  couldBeEmail?: boolean;
  initialFactors?: Partial<EffectivenessFactors>;
  onRate?: (score: number, couldBeEmail: boolean) => void;
  size?: "sm" | "md";
  readonly?: boolean;
}

export function RatingStars({
  meetingId,
  currentRating,
  couldBeEmail: initialCouldBeEmail,
  initialFactors,
  onRate,
  size = "md",
  readonly = false,
}: RatingStarsProps) {
  const [rating, setRating] = useState(currentRating || 0);
  const [hovering, setHovering] = useState(0);
  const [couldBeEmail, setCouldBeEmail] = useState(initialCouldBeEmail || false);
  const [submitting, setSubmitting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState("");
  const [factors, setFactors] = useState<EffectivenessFactors>({
    hadAgenda: initialFactors?.hadAgenda || false,
    hadActionItems: initialFactors?.hadActionItems || false,
    startedOnTime: initialFactors?.startedOnTime || false,
    participationBalanced: initialFactors?.participationBalanced || false,
  });

  const submitRating = async (
    score: number,
    cbe: boolean,
    f: EffectivenessFactors
  ) => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/rate/${meetingId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          score,
          couldBeEmail: cbe,
          hadAgenda: f.hadAgenda,
          hadActionItems: f.hadActionItems,
          startedOnTime: f.startedOnTime,
          participationBalanced: f.participationBalanced,
        }),
      });
      if (!res.ok) throw new Error("Failed to rate");
      onRate?.(score, cbe);
    } catch {
      setRating(currentRating || 0);
      setError("Failed to save");
      setTimeout(() => setError(""), 2000);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRate = async (score: number) => {
    if (readonly || submitting) return;
    setRating(score);
    await submitRating(score, couldBeEmail, factors);
  };

  const toggleCouldBeEmail = async () => {
    if (readonly || submitting) return;
    const newValue = !couldBeEmail;
    setCouldBeEmail(newValue);

    if (rating > 0) {
      await submitRating(rating, newValue, factors);
    }
  };

  const toggleFactor = async (key: keyof EffectivenessFactors) => {
    if (readonly || submitting) return;
    const newFactors = { ...factors, [key]: !factors[key] };
    setFactors(newFactors);

    if (rating > 0) {
      await submitRating(rating, couldBeEmail, newFactors);
    }
  };

  const starSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className="flex gap-0.5" role="radiogroup" aria-label="Meeting rating">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              onClick={() => handleRate(star)}
              onMouseEnter={() => !readonly && setHovering(star)}
              onMouseLeave={() => setHovering(0)}
              disabled={readonly || submitting}
              aria-label={`Rate ${star} out of 5`}
              className={cn(
                "transition-colors",
                readonly ? "cursor-default" : "cursor-pointer hover:scale-110"
              )}
            >
              <Star
                className={cn(
                  starSize,
                  "transition-colors",
                  (hovering || rating) >= star
                    ? "fill-yellow-400 text-yellow-400"
                    : "text-muted-foreground/30"
                )}
              />
            </button>
          ))}
        </div>
        {!readonly && (
          <button
            onClick={toggleCouldBeEmail}
            className={cn(
              "text-xs px-2 py-1 rounded-full border transition-colors",
              couldBeEmail
                ? "bg-amber-100 border-amber-300 text-amber-800"
                : "border-border text-muted-foreground hover:border-amber-300"
            )}
          >
            📧 email?
          </button>
        )}
        {!readonly && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-[#5a5a72] hover:text-[#34d399] transition-colors flex items-center gap-1"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            More
            {expanded ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>
        )}
      </div>

      {error && <p className="text-xs text-red-400" style={{ fontFamily: "var(--font-mono)" }}>{error}</p>}

      {expanded && !readonly && (
        <div className="flex flex-wrap gap-2 pt-1">
          {factorButtons.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => toggleFactor(key)}
              disabled={submitting}
              className={cn(
                "text-xs border px-2 py-1 transition-colors",
                factors[key]
                  ? "border-[#34d399] text-[#34d399] bg-[#34d399]/10"
                  : "border-[#1e1e3a] text-[#5a5a72] hover:border-[#34d399]/50"
              )}
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
