import type { GameSummary, PlatformFamily } from "@/lib/catalog/types";

export type SimilarSource = { source: string; similar: GameSummary[] };
export type Suggestion = { game: GameSummary; because: string[] };

/**
 * Junta os "jogos parecidos" de cada jogo curtido: quem aparece para mais jogos vem primeiro
 * (empate pela nota). Tira os já vistos/na lista e, com consoles marcados, os que não saem neles.
 */
export function rankSimilar(
  sources: SimilarSource[],
  opts: { exclude: Set<string>; platforms?: PlatformFamily[]; limit?: number },
): Suggestion[] {
  const byslug = new Map<string, Suggestion>();
  for (const { source, similar } of sources) {
    for (const game of similar) {
      if (opts.exclude.has(game.slug)) continue;
      if (opts.platforms?.length && !game.platformFamilies.some((f) => opts.platforms!.includes(f))) continue;
      const hit = byslug.get(game.slug);
      if (hit) {
        if (!hit.because.includes(source)) hit.because.push(source);
      } else byslug.set(game.slug, { game, because: [source] });
    }
  }
  return [...byslug.values()]
    .sort((a, b) => b.because.length - a.because.length || (b.game.rating ?? 0) - (a.game.rating ?? 0))
    .slice(0, opts.limit ?? 24);
}

export function similarReason(because: string[]): string {
  if (because.length <= 1) return `Parecido com ${because[0] ?? "o que você curtiu"}`;
  if (because.length === 2) return `Parecido com ${because[0]} e ${because[1]}`;
  return `Parecido com ${because[0]}, ${because[1]} e mais ${because.length - 2}`;
}
