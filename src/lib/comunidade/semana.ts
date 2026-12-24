import { summary, type Db } from "@/lib/conta/dados";
import type { GameSummary } from "@/lib/catalog/types";

export const WEEK_MS = 7 * 86_400_000;

export type WeeklyFinished = { game: GameSummary; count: number };

/**
 * Jogos que mais gente zerou nos últimos 7 dias. Só contagens: nada diz quem zerou,
 * e vale para todo mundo (a lista de cada pessoa continua privada).
 */
export async function weeklyFinished(db: Db, now: number, limit = 12): Promise<WeeklyFinished[]> {
  const { rows } = await db.query<{ slug: string; game: GameSummary; n: string | number }>(
    `select slug, (array_agg(game order by finished_at desc))[1] as game, count(distinct user_id) as n
       from list_items
      where status = 'zerei' and finished_at > $1 and finished_at <= $2
      group by slug
      order by n desc, max(finished_at) desc, slug
      limit $3`,
    [now - WEEK_MS, now, limit],
  );
  return rows.map((r) => ({ game: summary({ ...r.game, slug: r.slug }), count: Number(r.n) }));
}
