"use client";

import { useSyncExternalStore } from "react";
import type { GameSummary } from "@/lib/catalog/types";
import { createLocalStore, isRecord } from "./localStore";

export type CompareItem = Pick<GameSummary, "id" | "slug" | "name" | "coverUrl">;
export const MAX_COMPARE = 3;
export const COMPARE_FULL_NOTICE = "Você já escolheu 3 jogos. Tire um para adicionar outro.";

const unique = (items: CompareItem[]) => {
  const seen = new Set<string>();
  return items.filter((i) => !seen.has(i.slug) && seen.add(i.slug)).slice(0, MAX_COMPARE);
};

function parseCompare(raw: unknown): CompareItem[] | null {
  if (!isRecord(raw) || raw.v !== 1 || !Array.isArray(raw.jogos)) return null;
  const items: CompareItem[] = [];
  for (const v of raw.jogos) {
    if (!isRecord(v) || typeof v.slug !== "string" || !v.slug || typeof v.id !== "number" || typeof v.name !== "string") continue;
    items.push({ id: v.id, slug: v.slug, name: v.name, coverUrl: typeof v.coverUrl === "string" ? v.coverUrl : null });
  }
  return unique(items);
}

export const compareStore = createLocalStore<CompareItem[]>("gamesite:comparar", parseCompare, [], (jogos) => ({ v: 1, jogos }));

const pick = ({ id, slug, name, coverUrl }: CompareItem): CompareItem => ({ id, slug, name, coverUrl });

/** Aviso passageiro da barra de comparação (só em memória). */
export type CompareNotice = { text: string; id: number };
const noticeListeners = new Set<() => void>();
let notice: CompareNotice | null = null;
let noticeSeq = 0;
/** Cada aviso ganha um id novo, para o leitor de tela anunciar de novo um clique repetido. */
export const compareNoticeStore = {
  get: () => notice,
  set(next: string | null) {
    notice = next === null ? null : { text: next, id: ++noticeSeq };
    noticeListeners.forEach((cb) => cb());
  },
  subscribe(cb: () => void) {
    noticeListeners.add(cb);
    return () => noticeListeners.delete(cb);
  },
};
export const showCompareNotice = (text: string | null) => {
  if (text === null && notice === null) return;
  compareNoticeStore.set(text);
};
export function useCompareNotice(): CompareNotice | null {
  return useSyncExternalStore(compareNoticeStore.subscribe, compareNoticeStore.get, () => null);
}

export function toggleCompare(game: CompareItem): "added" | "removed" | "full" {
  const items = compareStore.get() ?? [];
  if (items.some((i) => i.slug === game.slug)) {
    compareStore.set(items.filter((i) => i.slug !== game.slug));
    showCompareNotice(null);
    return "removed";
  }
  if (items.length >= MAX_COMPARE) {
    showCompareNotice(COMPARE_FULL_NOTICE);
    return "full";
  }
  compareStore.set([...items, pick(game)]);
  showCompareNotice(null);
  return "added";
}

export function removeFromCompare(slug: string): void {
  compareStore.set((compareStore.get() ?? []).filter((i) => i.slug !== slug));
  showCompareNotice(null);
}

export function clearCompare(): void {
  compareStore.set([]);
  showCompareNotice(null);
}

export function setCompare(items: CompareItem[]): void {
  compareStore.set(unique(items.map(pick)));
}

export function useCompare(): CompareItem[] | null {
  return compareStore.useValue();
}
