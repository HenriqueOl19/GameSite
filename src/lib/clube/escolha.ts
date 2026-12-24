import type { GameSummary } from "@/lib/catalog/types";

export const CANDIDATES = 4;

/** Número pseudoaleatório fixo por texto (mulberry32 sobre um hash simples). */
function seeded(text: string): () => number {
  let h = 1779033703;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Candidatos de um mês: sempre os mesmos para o mesmo mês, sem os já escolhidos, um por estilo quando dá. */
export function pickCandidates(pool: GameSummary[], exclude: Set<string>, month: string, n = CANDIDATES): GameSummary[] {
  const rand = seeded(`clube:${month}`);
  const list = pool.filter((g) => g.slug && !exclude.has(g.slug));
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const out: GameSummary[] = [];
  const styles = new Set<string>();
  for (const g of list) {
    if (out.length >= n) break;
    const style = g.genres[0] ?? "";
    if (styles.has(style)) continue;
    styles.add(style);
    out.push(g);
  }
  for (const g of list) {
    if (out.length >= n) break;
    if (!out.includes(g)) out.push(g);
  }
  return out;
}
