import type { ListItem } from "./lista";

/** Jogos zerados para subir cada nível. */
export const PER_LEVEL = 3;

export type PlayerLevel = { level: number; finished: number; progress: number; perLevel: number; toNext: number };

/** O nível do jogador, só pelos jogos zerados da lista: começa no 1 e sobe a cada 3 zerados. */
export function playerLevel(items: ListItem[]): PlayerLevel {
  const finished = items.filter((i) => i.status === "zerei").length;
  const progress = finished % PER_LEVEL;
  return { level: Math.floor(finished / PER_LEVEL) + 1, finished, progress, perLevel: PER_LEVEL, toNext: PER_LEVEL - progress };
}
