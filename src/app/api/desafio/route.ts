import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { json } from "@/lib/conta/rota";
import { dayStats, type DayStats } from "@/lib/desafio/dados";
import { todayPuzzle } from "@/lib/desafio/hoje";

/** O desafio de hoje: a capa e as dicas, sem o nome do jogo. */
export async function GET() {
  let puzzle;
  try {
    puzzle = await todayPuzzle(Date.now());
  } catch {
    puzzle = null;
  }
  if (!puzzle) return json({ error: "indisponível" }, 503);
  let stats: DayStats | null = null;
  const db = getPool();
  if (db) {
    try {
      stats = await dayStats(db as unknown as Db, puzzle.day);
    } catch {
      stats = null;
    }
  }
  const { game } = puzzle;
  return json({ day: puzzle.day, number: puzzle.number, image: game.coverUrl, hints: { year: game.year, genres: game.genres.slice(0, 3) }, stats });
}
