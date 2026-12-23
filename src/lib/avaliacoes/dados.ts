import type { Db } from "@/lib/conta/dados";
import { profileHandle } from "@/lib/comunidade/handle";
import { helpfulColumns } from "@/lib/comunidade/util";
import { shortName } from "./nome";

export type Review = {
  id: number; author: string; authorHandle: string; image: string | null; stars: number; body: string; createdAt: number;
  mine: boolean; hidden: boolean; helpful: number; votedByMe: boolean;
};
export type ReviewInput = { slug: string; gameName: string; stars: number; body: string };
export type ReviewPage = { average: number | null; count: number; reviews: Review[]; next: number | null };
export type HiddenReview = { id: number; slug: string; gameName: string; stars: number; body: string; reports: number; createdAt: number };

export const REPORTS_TO_HIDE = 3;
export const PAGE_SIZE = 10;
export const MAX_PER_HOUR = 20;

type Row = {
  id: string | number; user_id: string; name: string | null; image: string | null; stars: number; body: string; status: string; created_at: Date | string;
  helpful: number; voted: boolean;
};

/** viewerParam: o placeholder ($n) com o id de quem lê, para saber se votou "Útil". */
const select = (viewerParam: string) =>
  `select r.id, r.user_id, u.name, u.image, r.stars, r.body, r.status, r.created_at, ${helpfulColumns("review", "r", viewerParam)}
   from reviews r join "user" u on u.id = r.user_id`;

function toReview(row: Row, viewerId: string | null): Review {
  return {
    id: Number(row.id),
    author: shortName(row.name ?? ""),
    authorHandle: profileHandle(row.name, row.user_id),
    image: row.image ?? null,
    stars: Number(row.stars),
    body: row.body,
    createdAt: new Date(row.created_at).getTime(),
    mine: viewerId !== null && row.user_id === viewerId,
    hidden: row.status === "hidden",
    helpful: Number(row.helpful ?? 0),
    votedByMe: Boolean(row.voted),
  };
}

/** Visíveis (e as escondidas do próprio leitor), mais úteis primeiro (empate: mais novas); média e contagem só das visíveis. */
export async function listReviews(db: Db, slug: string, viewerId: string | null, offset = 0): Promise<ReviewPage> {
  const stats = await db.query<{ avg: string | null; n: number }>(
    `select avg(stars)::float8 as avg, count(*)::int as n from reviews where slug = $1 and status = 'visible'`,
    [slug],
  );
  const { rows } = await db.query<Row>(
    `${select("$2")} where r.slug = $1 and (r.status = 'visible' or r.user_id = $2)
     order by helpful desc, r.id desc limit ${PAGE_SIZE + 1} offset $3`,
    [slug, viewerId, offset],
  );
  const page = rows.slice(0, PAGE_SIZE).map((r) => toReview(r, viewerId));
  const avg = stats.rows[0]?.avg;
  return {
    average: avg === null || avg === undefined ? null : Math.round(Number(avg) * 10) / 10,
    count: stats.rows[0]?.n ?? 0,
    reviews: page,
    next: rows.length > PAGE_SIZE ? offset + PAGE_SIZE : null,
  };
}

export async function getMyReview(db: Db, userId: string, slug: string): Promise<Review | null> {
  const { rows } = await db.query<Row>(`${select("$1")} where r.user_id = $1 and r.slug = $2`, [userId, slug]);
  return rows[0] ? toReview(rows[0], userId) : null;
}

export async function hasFinished(db: Db, userId: string, slug: string): Promise<boolean> {
  const { rows } = await db.query(`select 1 from list_items where user_id = $1 and slug = $2 and status = 'zerei'`, [userId, slug]);
  return rows.length > 0;
}

/** Cria ou edita a avaliação da pessoa no jogo; a edição mantém o status (escondida continua escondida). */
export async function upsertReview(db: Db, userId: string, input: ReviewInput): Promise<Review> {
  await db.query(
    `insert into reviews (user_id, slug, game_name, stars, body) values ($1, $2, $3, $4, $5)
     on conflict (user_id, slug) do update set game_name = excluded.game_name, stars = excluded.stars, body = excluded.body, updated_at = now()`,
    [userId, input.slug, input.gameName, input.stars, input.body],
  );
  return (await getMyReview(db, userId, input.slug))!;
}

export async function deleteReview(db: Db, userId: string, slug: string): Promise<void> {
  await db.query(`delete from reviews where user_id = $1 and slug = $2`, [userId, slug]);
}

/** Uma denúncia por pessoa; com REPORTS_TO_HIDE denúncias a avaliação fica escondida. */
export async function reportReview(db: Db, userId: string, reviewId: number): Promise<"ok" | "own" | "missing"> {
  const { rows } = await db.query<{ user_id: string }>(`select user_id from reviews where id = $1`, [reviewId]);
  if (!rows[0]) return "missing";
  if (rows[0].user_id === userId) return "own";
  await db.query(`insert into review_reports (review_id, user_id) values ($1, $2) on conflict do nothing`, [reviewId, userId]);
  await db.query(
    `update reviews set status = 'hidden' where id = $1 and (select count(*) from review_reports where review_id = $1) >= ${REPORTS_TO_HIDE}`,
    [reviewId],
  );
  return "ok";
}

export async function countRecentSubmissions(db: Db, userId: string): Promise<number> {
  const { rows } = await db.query<{ n: number }>(
    `select count(*)::int as n from submission_log where user_id = $1 and created_at > now() - interval '1 hour'`,
    [userId],
  );
  return rows[0]?.n ?? 0;
}

export async function logSubmission(db: Db, userId: string): Promise<void> {
  await db.query(`delete from submission_log where user_id = $1 and created_at < now() - interval '1 day'`, [userId]);
  await db.query(`insert into submission_log (user_id) values ($1)`, [userId]);
}

export async function listHidden(db: Db): Promise<HiddenReview[]> {
  const { rows } = await db.query<{ id: string | number; slug: string; game_name: string; stars: number; body: string; reports: number; created_at: Date | string }>(
    `select r.id, r.slug, r.game_name, r.stars, r.body, r.created_at, (select count(*)::int from review_reports p where p.review_id = r.id) as reports
     from reviews r where r.status = 'hidden' order by r.id desc limit 200`,
  );
  return rows.map((r) => ({ id: Number(r.id), slug: r.slug, gameName: r.game_name, stars: Number(r.stars), body: r.body, reports: r.reports, createdAt: new Date(r.created_at).getTime() }));
}

export async function restoreReview(db: Db, id: number): Promise<void> {
  await db.query(`delete from review_reports where review_id = $1`, [id]);
  await db.query(`update reviews set status = 'visible' where id = $1`, [id]);
}

export async function adminDeleteReview(db: Db, id: number): Promise<void> {
  await db.query(`delete from reviews where id = $1`, [id]);
}
