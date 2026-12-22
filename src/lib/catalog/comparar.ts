import type { GameDetail, PortugueseSupport } from "./types";

export const MAX_COMPARE_SLUGS = 3;

/** `?jogos=a,b,c`: separa por vírgula, tira espaços, vazios e repetidos, e limita a 3. */
export function parseCompareSlugs(v: string | string[] | undefined): string[] {
  const raw = Array.isArray(v) ? v.join(",") : (v ?? "");
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const slug = part.trim();
    if (slug && !out.includes(slug)) out.push(slug);
  }
  return out.slice(0, MAX_COMPARE_SLUGS);
}

/** pt-BR com áudio 4 > pt-BR com legenda 3 > pt-BR só interface 2 > pt-PT 1 > nenhum 0. */
export function portugueseRank(p: PortugueseSupport): number {
  if (p.kind === "pt-PT") return 1;
  if (p.kind !== "pt-BR") return 0;
  if (p.audio) return 4;
  if (p.subtitles) return 3;
  return 2;
}

/** Texto curto para a linha "Português". */
export function portugueseText(p: PortugueseSupport): string {
  if (p.kind === "unknown") return "Sem informação";
  if (p.kind === "none") return "Sem português";
  const parts = [p.interface && "interface", p.subtitles && "legendas", p.audio && "áudio"].filter(Boolean) as string[];
  const list = parts.length === 0 ? "parcial" : parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} e ${parts.at(-1)}`;
  if (p.kind === "pt-PT") return `Só pt-PT: ${list}`;
  return list.charAt(0).toUpperCase() + list.slice(1);
}

export type HighlightRow = "critics" | "players" | "time" | "platforms" | "portuguese";

/** Ids com o melhor valor; empates destacam todos; valores ausentes (null) nunca. */
function best(games: GameDetail[], value: (g: GameDetail) => number | null, pick: "max" | "min"): Set<number> {
  const scored = games.map((g) => [g.id, value(g)] as const).filter((e): e is readonly [number, number] => e[1] !== null);
  if (scored.length === 0) return new Set();
  const target = pick === "max" ? Math.max(...scored.map((e) => e[1])) : Math.min(...scored.map((e) => e[1]));
  return new Set(scored.filter((e) => e[1] === target).map((e) => e[0]));
}

export function compareHighlights(games: GameDetail[]): Record<HighlightRow, Set<number>> {
  return {
    critics: best(games, (g) => g.ratings.critics?.score ?? null, "max"),
    players: best(games, (g) => g.ratings.players?.score ?? null, "max"),
    // "Tempo para zerar" mostra a história principal (hastily), como o cartão da página do jogo.
    time: best(games, (g) => g.timeToBeat?.hastily ?? null, "min"),
    platforms: best(games, (g) => g.platforms.filter((p) => p.available).length || null, "max"),
    portuguese: best(games, (g) => portugueseRank(g.portuguese) || null, "max"),
  };
}
