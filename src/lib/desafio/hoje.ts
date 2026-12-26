import "server-only";
import { getBaralhoMatch } from "@/lib/catalog/catalog";
import type { GameSummary } from "@/lib/catalog/types";
import { challengeDay, pickDaily, puzzleNumber } from "./dia";

export type TodayPuzzle = { day: string; number: number; game: GameSummary };

/** O desafio de hoje (null se o catálogo não respondeu). */
export async function todayPuzzle(now: number): Promise<TodayPuzzle | null> {
  const day = challengeDay(now);
  const game = pickDaily(await getBaralhoMatch(), day);
  return game ? { day, number: puzzleNumber(day), game } : null;
}
