"use client";

import type { GameSummary } from "@/lib/catalog/types";
import { parseGameSummary, pickSummary } from "./gameSummary";
import { createLocalStore, isRecord } from "./localStore";

export type RecentItem = GameSummary & { viewedAt: number };
export const MAX_RECENT = 12;

function parseRecent(raw: unknown): RecentItem[] | null {
  if (!isRecord(raw) || raw.v !== 1 || !Array.isArray(raw.jogos)) return null;
  const seen = new Set<string>();
  const out: RecentItem[] = [];
  for (const v of raw.jogos) {
    const g = parseGameSummary(v);
    if (!g || seen.has(g.slug)) continue;
    seen.add(g.slug);
    const viewedAt = isRecord(v) && typeof v.viewedAt === "number" ? v.viewedAt : 0;
    out.push({ ...g, viewedAt });
  }
  return out.slice(0, MAX_RECENT);
}

export const recentStore = createLocalStore<RecentItem[]>("gamesite:vistos", parseRecent, [], (jogos) => ({ v: 1, jogos }));

/** Põe o jogo no começo, sem repetir, com no máximo 12. */
export function recordView(game: GameSummary): void {
  const rest = (recentStore.get() ?? []).filter((i) => i.slug !== game.slug);
  recentStore.set([{ ...pickSummary(game), viewedAt: Date.now() }, ...rest].slice(0, MAX_RECENT));
}

export function clearRecent(): void {
  recentStore.set([]);
}

export function useRecent(): RecentItem[] | null {
  return recentStore.useValue();
}
