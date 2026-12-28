import { parseGameSummary } from "@/lib/browser/gameSummary";
import type { GameSummary } from "@/lib/catalog/types";
import { isRecord } from "@/lib/isRecord";
import { GAME_SLUG } from "@/lib/catalog/slug";

/** Situações da Minha lista (as mesmas de lib/browser/lista.ts). */
export const CONTA_STATUSES = ["quero", "jogando", "pausado", "desejo", "zerei"] as const;
export type ContaStatus = (typeof CONTA_STATUSES)[number];
export type ContaItem = GameSummary & { status: ContaStatus; addedAt: number; target?: number; finishedAt?: number; position?: number; steamMinutes?: number };
export type ContaVisto = GameSummary & { viewedAt: number };
export type ContaDados = { lista: ContaItem[]; vistos: ContaVisto[] };

export const MAX_CONTA_LISTA = 1000;
export const MAX_CONTA_VISTOS = 12;
const SLUG = GAME_SLUG;
const MAX_TARGET = 9_999_999;

/** O resumo do jogo que veio do navegador, limpo: capa só do IGDB, textos com tamanho limitado. */
export function cleanGame(v: unknown): GameSummary | null {
  const g = parseGameSummary(v);
  if (!g || !SLUG.test(g.slug) || g.slug.length > 120 || !Number.isInteger(g.id)) return null;
  return {
    ...g,
    name: g.name.slice(0, 200),
    coverUrl: g.coverUrl?.startsWith("https://images.igdb.com/") ? g.coverUrl : null,
    genres: g.genres.slice(0, 10).map((s) => s.slice(0, 60)),
  };
}

const time = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : null);

export function parseContaItem(v: unknown): ContaItem | null {
  const g = cleanGame(v);
  if (!g || !isRecord(v) || !CONTA_STATUSES.includes(v.status as ContaStatus)) return null;
  const addedAt = time(v.addedAt) ?? 0;
  const target = Number.isInteger(v.target) && (v.target as number) > 0 && (v.target as number) <= MAX_TARGET ? (v.target as number) : undefined;
  const finishedAt = time(v.finishedAt);
  const position = typeof v.position === "number" && Number.isFinite(v.position) ? Math.round(v.position) : null;
  const steamMinutes = Number.isInteger(v.steamMinutes) && (v.steamMinutes as number) >= 0 && (v.steamMinutes as number) < 1e9 ? (v.steamMinutes as number) : null;
  return {
    ...g,
    status: v.status as ContaStatus,
    addedAt,
    ...(target ? { target } : {}),
    ...(finishedAt ? { finishedAt } : {}),
    ...(position !== null ? { position } : {}),
    ...(steamMinutes !== null ? { steamMinutes } : {}),
  };
}

export function parseContaVisto(v: unknown): ContaVisto | null {
  const g = cleanGame(v);
  const viewedAt = isRecord(v) ? time(v.viewedAt) : null;
  return g && viewedAt !== null ? { ...g, viewedAt } : null;
}
