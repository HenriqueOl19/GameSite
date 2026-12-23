import type { Db } from "@/lib/conta/dados";

export type HelpfulKind = "review" | "reply";
const TABLE: Record<HelpfulKind, string> = { review: "reviews", reply: "forum_replies" };

/** Subconsultas para os SELECTs de avaliações/respostas: total de votos e se o leitor votou. */
export const helpfulColumns = (kind: HelpfulKind, alias: string, viewerParam: string) =>
  `(select count(*)::int from helpful_votes v where v.kind = '${kind}' and v.target_id = ${alias}.id) as helpful,
   exists (select 1 from helpful_votes v where v.kind = '${kind}' and v.target_id = ${alias}.id and v.user_id = ${viewerParam}) as voted`;

/** Liga ou desliga o voto "Útil" (idempotente). Não vale no próprio texto nem em itens escondidos. */
export async function setHelpful(db: Db, userId: string, kind: HelpfulKind, id: number, on: boolean): Promise<{ count: number; voted: boolean } | "own" | "missing"> {
  const { rows } = await db.query<{ user_id: string }>(`select user_id from ${TABLE[kind]} where id = $1 and status = 'visible'`, [id]);
  if (!rows[0]) return "missing";
  if (rows[0].user_id === userId) return "own";
  if (on) await db.query(`insert into helpful_votes (kind, target_id, user_id) values ($1, $2, $3) on conflict do nothing`, [kind, id, userId]);
  else await db.query(`delete from helpful_votes where kind = $1 and target_id = $2 and user_id = $3`, [kind, id, userId]);
  const count = await db.query<{ n: number }>(`select count(*)::int as n from helpful_votes where kind = $1 and target_id = $2`, [kind, id]);
  return { count: count.rows[0].n, voted: on };
}
