import type { Db } from "@/lib/conta/dados";
import { MAX_TRIES } from "./dia";

export type DayStats = { played: number; solved: number; distribution: number[] };

/** Conta um resultado (sem dizer de quem): tentativas 1–6, ou 0 se não acertou. */
export async function recordResult(db: Db, day: string, attempts: number): Promise<void> {
  await db.query(
    `insert into daily_results (day, attempts, players) values ($1, $2, 1)
     on conflict (day, attempts) do update set players = daily_results.players + 1`,
    [day, attempts],
  );
}

export async function dayStats(db: Db, day: string): Promise<DayStats> {
  const r = await db.query<{ attempts: number; players: number }>(`select attempts, players from daily_results where day = $1`, [day]);
  const distribution = Array.from({ length: MAX_TRIES }, () => 0);
  let played = 0;
  for (const row of r.rows) {
    const n = Number(row.players);
    played += n;
    if (row.attempts >= 1 && row.attempts <= MAX_TRIES) distribution[row.attempts - 1] += n;
  }
  return { played, solved: distribution.reduce((a, b) => a + b, 0), distribution };
}
