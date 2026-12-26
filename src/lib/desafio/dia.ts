import type { GameSummary } from "@/lib/catalog/types";
import { normalizeName } from "@/lib/catalog/buscaTexto";

export const MAX_TRIES = 6;
/** Quantos "pixels" de largura a capa tem em cada tentativa (a última, quase nítida). */
export const PIXELS = [8, 12, 18, 28, 44, 72];
/** O primeiro desafio. */
export const FIRST_DAY = "2026-12-26";

const OFFSET_MS = 3 * 3600_000; // Brasília, UTC−3
const DAY_MS = 86_400_000;
const DAY_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export const isDay = (v: unknown): v is string => typeof v === "string" && DAY_RE.test(v);

/** "AAAA-MM-DD" no horário de Brasília. */
export const challengeDay = (ms: number) => new Date(ms - OFFSET_MS).toISOString().slice(0, 10);

const dayIndex = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS);

export const puzzleNumber = (day: string) => dayIndex(day) - dayIndex(FIRST_DAY) + 1;

/** Embaralha de forma fixa (mesma semente, mesma ordem). */
function shuffled<T>(items: T[], seed: number): T[] {
  let a = seed >>> 0 || 1;
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** O jogo do dia: uma ordem fixa do baralho (por id), andando um por dia. */
export function pickDaily(pool: GameSummary[], day: string): GameSummary | null {
  if (pool.length === 0) return null;
  const order = shuffled([...pool].sort((x, y) => x.id - y.id), 20261226);
  const i = ((dayIndex(day) % order.length) + order.length) % order.length;
  return order[i];
}

export function isRightGuess(answer: Pick<GameSummary, "slug" | "name">, guess: { slug: string; name: string }): boolean {
  if (guess.slug === answer.slug) return true;
  const a = normalizeName(answer.name).replace(/[^a-z0-9]+/g, " ").trim();
  const b = normalizeName(guess.name).replace(/[^a-z0-9]+/g, " ").trim();
  return a !== "" && a === b;
}
