import type { GameSummary } from "@/lib/catalog/types";

export type MatchAction = "quero" | "zerei" | "pular";
export type Weights = Record<string, number>;

/** Quantas cartas até mostrar os jogos parecidos pela primeira vez. */
export const RESULT_AT = 15;
/** Chance de mostrar um gênero diferente do favorito, para não ficar só no mesmo. */
const EXPLORE = 0.2;
const POINTS: Record<MatchAction, number> = { quero: 2, zerei: 2, pular: -1 };
export function learn(weights: Weights, game: GameSummary, action: MatchAction): Weights {
  const next = { ...weights };
  for (const genre of game.genres) next[genre] = (next[genre] ?? 0) + POINTS[action];
  return next;
}

const favorite = (weights: Weights): string | null => {
  let best: string | null = null;
  for (const [genre, w] of Object.entries(weights)) if (w > 0 && (best === null || w > weights[best])) best = genre;
  return best;
};

/** A próxima carta: a que mais combina com o gosto até aqui (com um pouco de acaso), às vezes uma fora do favorito. */
export function nextCard(deck: GameSummary[], seen: Set<string>, weights: Weights, rand: () => number = Math.random): GameSummary | null {
  const left = deck.filter((g) => !seen.has(g.slug));
  if (left.length === 0) return null;
  const fav = favorite(weights);
  if (fav && rand() < EXPLORE) {
    const others = left.filter((g) => !g.genres.includes(fav));
    if (others.length > 0) return others[Math.floor(rand() * others.length)];
  }
  let best = left[0];
  let bestScore = -Infinity;
  for (const g of left) {
    const taste = g.genres.reduce((sum, genre) => sum + (weights[genre] ?? 0), 0);
    const score = taste + (g.rating ?? 70) / 100 + rand() * 0.3;
    if (score > bestScore) {
      best = g;
      bestScore = score;
    }
  }
  return best;
}
