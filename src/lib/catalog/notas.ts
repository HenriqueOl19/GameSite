import type { GameDetail, Ratings } from "./types";

/** Uma palavra sobre a nota, nas mesmas faixas de cor do site (com um degrau a mais no topo). */
export function ratingVerdict(score: number): string {
  if (score >= 90) return "Aclamado";
  if (score >= 75) return "Bem avaliado";
  if (score >= 50) return "Misto";
  return "Mal avaliado";
}

const AGREE_WITHIN = 5;

/** Compara a nota da crítica com a dos jogadores. Sem as duas, não há o que comparar. */
export function ratingGap(ratings: Ratings): string | null {
  if (!ratings.critics || !ratings.players) return null;
  const diff = ratings.critics.score - ratings.players.score;
  if (Math.abs(diff) <= AGREE_WITHIN) return "Crítica e jogadores concordam";
  return diff > 0 ? `A crítica gostou mais (+${diff} pontos)` : `Os jogadores gostaram mais (+${-diff} pontos)`;
}

export type ComparisonRow = { id: number; slug: string; name: string; rating: number; current: boolean };

const MAX_ROWS = 10;

/** O jogo e os da mesma franquia e do mesmo estúdio que têm nota, sem repetir, do maior para o menor. */
export function comparisonRows(game: GameDetail): ComparisonRow[] {
  const seen = new Set<number>([game.id]);
  const others: ComparisonRow[] = [];
  for (const g of [...game.franchiseGames, ...game.studioGames]) {
    if (g.rating === null || seen.has(g.id)) continue;
    seen.add(g.id);
    others.push({ id: g.id, slug: g.slug, name: g.name, rating: g.rating, current: false });
  }
  if (others.length === 0) return [];
  const best = others.sort((a, b) => b.rating - a.rating).slice(0, game.rating === null ? MAX_ROWS : MAX_ROWS - 1);
  const rows =
    game.rating === null
      ? best
      : [...best, { id: game.id, slug: game.slug, name: game.name, rating: game.rating, current: true }];
  return rows.sort((a, b) => b.rating - a.rating || Number(b.current) - Number(a.current));
}

/** Onde ler as análises de verdade: a crítica no OpenCritic; jogadores na Steam (se houver) ou no Metacritic. */
export function reviewLinks(game: GameDetail): { label: string; url: string }[] {
  const name = encodeURIComponent(game.name);
  const steam = game.stores.find((s) => s.store === "steam");
  return [
    { label: "Análises da crítica no OpenCritic", url: `https://opencritic.com/search?criteria=${name}` },
    steam
      ? { label: "Avaliações de jogadores na Steam", url: `${steam.url.split("#")[0]}#app_reviews_hash` }
      : { label: "Avaliações de jogadores no Metacritic", url: `https://www.metacritic.com/search/${name}/` },
  ];
}
