import { useSyncExternalStore } from "react";

/** Média e contagem da comunidade por jogo, publicadas pela seção de avaliações e lidas pela pílula perto do título. */
export type ReviewSummary = { average: number | null; count: number };

const data = new Map<string, ReviewSummary>();
const listeners = new Set<() => void>();

export function setReviewSummary(slug: string, summary: ReviewSummary): void {
  const old = data.get(slug);
  if (old && old.average === summary.average && old.count === summary.count) return;
  data.set(slug, summary);
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useReviewSummary(slug: string): ReviewSummary | null {
  return useSyncExternalStore(subscribe, () => data.get(slug) ?? null, () => null);
}
