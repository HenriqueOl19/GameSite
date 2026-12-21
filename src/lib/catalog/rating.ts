export type RatingTone = "high" | "mid" | "low";

/** Cor da nota: verde ≥ 75, amarelo 50–74, vermelho < 50. */
export function ratingTone(rating: number | null): RatingTone | null {
  if (rating === null) return null;
  if (rating >= 75) return "high";
  if (rating >= 50) return "mid";
  return "low";
}
