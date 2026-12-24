import { REPORTS_TO_HIDE } from "@/lib/avaliacoes/dados";
import { shortName } from "@/lib/avaliacoes/nome";
import type { Db } from "@/lib/conta/dados";
import { profileHandle } from "@/lib/comunidade/handle";
import { helpfulColumns } from "@/lib/comunidade/util";
import { CLUB_AUTHOR, type ForumTag } from "./tags";

export type TopicSummary = {
  id: number;
  title: string;
  tag: ForumTag;
  spoiler: boolean;
  author: string | null;
  authorHandle: string | null;
  image: string | null;
  replies: number;
  solved: boolean;
  lastActivityAt: number;
  createdAt: number;
  mine: boolean;
  hidden: boolean;
  deleted: boolean;
};
export type Topic = TopicSummary & { slug: string; gameName: string; body: string; edited: boolean; solutionId: number | null };
export type Reply = {
  id: number; author: string; authorHandle: string; image: string | null; body: string; spoiler: boolean; createdAt: number; edited: boolean;
  mine: boolean; hidden: boolean; helpful: number; votedByMe: boolean; solution: boolean;
};
export type TopicInput = { slug: string; gameName: string; tag: ForumTag; title: string; body: string; spoiler: boolean };
export type ReplyInput = { body: string; spoiler: boolean };
export type ForumKind = "topic" | "reply";
export type HiddenForumItem = { kind: ForumKind; id: number; topicId: number; slug: string; gameName: string; title: string; excerpt: string; reports: number; createdAt: number };

export const TOPICS_PAGE = 20;
export const REPLIES_PAGE = 50;

type TopicRow = {
  id: string | number; slug: string; game_name: string; user_id: string | null; tag: ForumTag; title: string; body: string; spoiler: boolean;
  status: string; deleted: boolean; edited: boolean; reply_count: number; last_activity_at: Date | string; created_at: Date | string; name: string | null; image: string | null; solution_id: string | number | null;
};
type ReplyRow = {
  id: string | number; user_id: string; body: string; spoiler: boolean; status: string; edited: boolean; created_at: Date | string;
  name: string | null; image: string | null; helpful: number; voted: boolean; solution: boolean;
};

const ms = (d: Date | string) => new Date(d).getTime();
// A solução só conta enquanto a resposta estiver visível.
const TOPIC_SELECT = `select t.*, u.name, u.image,
  (select s.id from forum_replies s where s.id = t.solution_reply_id and s.status = 'visible') as solution_id
  from forum_topics t left join "user" u on u.id = t.user_id`;
/** viewerParam: placeholder ($n) com o id de quem lê, para saber se votou "Útil". */
const replySelect = (viewerParam: string) => `select r.*, u.name, u.image, ${helpfulColumns("reply", "r", viewerParam)},
  coalesce(t.solution_reply_id = r.id, false) as solution
  from forum_replies r join "user" u on u.id = r.user_id join forum_topics t on t.id = r.topic_id`;

function toTopic(row: TopicRow, viewerId: string | null): Topic {
  const mine = viewerId !== null && row.user_id === viewerId;
  const hidden = row.status === "hidden";
  // Escondido para quem não é o autor, ou apagado: sem título nem texto.
  const blank = row.deleted || (hidden && !mine);
  return {
    id: Number(row.id),
    slug: row.slug,
    gameName: row.game_name,
    title: blank ? "" : row.title,
    body: blank ? "" : row.body,
    tag: row.tag,
    spoiler: blank ? false : row.spoiler,
    author: row.deleted ? null : row.user_id ? shortName(row.name ?? "") : row.tag === "clube" ? CLUB_AUTHOR : null,
    authorHandle: row.deleted || !row.user_id ? null : profileHandle(row.name, row.user_id),
    image: row.deleted ? null : (row.image ?? null),
    replies: Number(row.reply_count),
    lastActivityAt: ms(row.last_activity_at),
    createdAt: ms(row.created_at),
    mine,
    hidden,
    deleted: row.deleted,
    edited: row.edited,
    solutionId: row.solution_id === null || row.solution_id === undefined ? null : Number(row.solution_id),
    solved: row.solution_id !== null && row.solution_id !== undefined,
  };
}

const summary = (t: Topic): TopicSummary => ({
  id: t.id, title: t.title, tag: t.tag, spoiler: t.spoiler, author: t.author, authorHandle: t.authorHandle, image: t.image, replies: t.replies,
  solved: t.solved, lastActivityAt: t.lastActivityAt, createdAt: t.createdAt, mine: t.mine, hidden: t.hidden, deleted: t.deleted,
});

function toReply(row: ReplyRow, viewerId: string | null): Reply {
  return {
    id: Number(row.id),
    author: shortName(row.name ?? ""),
    authorHandle: profileHandle(row.name, row.user_id),
    image: row.image ?? null,
    body: row.body,
    spoiler: row.spoiler,
    createdAt: ms(row.created_at),
    edited: row.edited,
    mine: viewerId !== null && row.user_id === viewerId,
    hidden: row.status === "hidden",
    helpful: Number(row.helpful ?? 0),
    votedByMe: Boolean(row.voted),
    solution: Boolean(row.solution) && row.status === "visible",
  };
}

/** Recalcula respostas visíveis e última atividade do tópico. */
async function refreshTopic(db: Db, topicId: number): Promise<void> {
  await db.query(
    `update forum_topics t set
       reply_count = (select count(*) from forum_replies r where r.topic_id = t.id and r.status = 'visible'),
       last_activity_at = greatest(t.created_at, coalesce((select max(r.created_at) from forum_replies r where r.topic_id = t.id and r.status = 'visible'), t.created_at))
     where t.id = $1`,
    [topicId],
  );
}

export async function listTopics(
  db: Db,
  slug: string,
  viewerId: string | null,
  { tag, offset = 0, limit = TOPICS_PAGE }: { tag?: ForumTag; offset?: number; limit?: number } = {},
): Promise<{ topics: TopicSummary[]; hasMore: boolean }> {
  const { rows } = await db.query<TopicRow>(
    `${TOPIC_SELECT} where t.slug = $1 and (t.status = 'visible' or t.user_id = $2) and ($3::text is null or t.tag = $3)
     order by t.last_activity_at desc, t.id desc limit $4 offset $5`,
    [slug, viewerId, tag ?? null, limit + 1, offset],
  );
  return { topics: rows.slice(0, limit).map((r) => summary(toTopic(r, viewerId))), hasMore: rows.length > limit };
}

export async function getTopic(db: Db, id: number, viewerId: string | null): Promise<Topic | null> {
  const { rows } = await db.query<TopicRow>(`${TOPIC_SELECT} where t.id = $1`, [id]);
  return rows[0] ? toTopic(rows[0], viewerId) : null;
}

export async function listReplies(db: Db, topicId: number, viewerId: string | null, offset = 0): Promise<{ replies: Reply[]; hasMore: boolean }> {
  const { rows } = await db.query<ReplyRow>(
    `${replySelect("$2")} where r.topic_id = $1 and (r.status = 'visible' or r.user_id = $2) order by r.id limit $3 offset $4`,
    [topicId, viewerId, REPLIES_PAGE + 1, offset],
  );
  return { replies: rows.slice(0, REPLIES_PAGE).map((r) => toReply(r, viewerId)), hasMore: rows.length > REPLIES_PAGE };
}

export async function createTopic(db: Db, userId: string, input: TopicInput): Promise<Topic> {
  const { rows } = await db.query<{ id: string | number }>(
    `insert into forum_topics (slug, game_name, user_id, tag, title, body, spoiler) values ($1, $2, $3, $4, $5, $6, $7) returning id`,
    [input.slug, input.gameName, userId, input.tag, input.title, input.body, input.spoiler],
  );
  return (await getTopic(db, Number(rows[0].id), userId))!;
}

/** Só o autor edita (e não em tópico apagado); o jogo não muda. */
export async function updateTopic(db: Db, userId: string, id: number, input: TopicInput): Promise<Topic | null> {
  const { rows } = await db.query<{ id: string | number }>(
    `update forum_topics set tag = $3, title = $4, body = $5, spoiler = $6, edited = true, updated_at = now()
     where id = $1 and user_id = $2 and not deleted returning id`,
    [id, userId, input.tag, input.title, input.body, input.spoiler],
  );
  return rows[0] ? getTopic(db, id, userId) : null;
}

/** Sem respostas: apaga. Com respostas: vira "apagado" (sem título, texto nem autor) e fecha. */
export async function deleteTopic(db: Db, userId: string, id: number): Promise<boolean> {
  const { rows } = await db.query(`select 1 from forum_topics where id = $1 and user_id = $2`, [id, userId]);
  if (!rows.length) return false;
  await db.query(`delete from forum_topics t where t.id = $1 and not exists (select 1 from forum_replies r where r.topic_id = t.id)`, [id]);
  await db.query(`update forum_topics set deleted = true, title = '', body = '', spoiler = false, user_id = null, updated_at = now() where id = $1`, [id]);
  return true;
}

export async function createReply(db: Db, userId: string, topicId: number, input: ReplyInput): Promise<Reply | "closed" | "missing"> {
  const { rows } = await db.query<{ status: string; deleted: boolean }>(`select status, deleted from forum_topics where id = $1`, [topicId]);
  if (!rows[0]) return "missing";
  if (rows[0].deleted || rows[0].status !== "visible") return "closed";
  const ins = await db.query<{ id: string | number }>(
    `insert into forum_replies (topic_id, user_id, body, spoiler) values ($1, $2, $3, $4) returning id`,
    [topicId, userId, input.body, input.spoiler],
  );
  await refreshTopic(db, topicId);
  return (await getReply(db, Number(ins.rows[0].id), userId))!;
}

export async function getReply(db: Db, id: number, viewerId: string | null): Promise<Reply | null> {
  const { rows } = await db.query<ReplyRow>(`${replySelect("$2")} where r.id = $1`, [id, viewerId]);
  return rows[0] ? toReply(rows[0], viewerId) : null;
}

export async function updateReply(db: Db, userId: string, id: number, input: ReplyInput): Promise<Reply | null> {
  const { rows } = await db.query(
    `update forum_replies set body = $3, spoiler = $4, edited = true, updated_at = now() where id = $1 and user_id = $2 returning id`,
    [id, userId, input.body, input.spoiler],
  );
  return rows.length ? getReply(db, id, userId) : null;
}

export async function deleteReply(db: Db, userId: string, id: number): Promise<boolean> {
  const { rows } = await db.query<{ topic_id: string | number }>(`delete from forum_replies where id = $1 and user_id = $2 returning topic_id`, [id, userId]);
  if (!rows[0]) return false;
  await refreshTopic(db, Number(rows[0].topic_id));
  return true;
}

const TABLE: Record<ForumKind, string> = { topic: "forum_topics", reply: "forum_replies" };

/** Uma denúncia por pessoa; com REPORTS_TO_HIDE fica escondido (resposta escondida sai da contagem). */
export async function report(db: Db, userId: string, kind: ForumKind, id: number): Promise<"ok" | "own" | "missing"> {
  const { rows } = await db.query<{ user_id: string | null }>(`select user_id from ${TABLE[kind]} where id = $1`, [id]);
  if (!rows[0]) return "missing";
  if (rows[0].user_id === userId) return "own";
  await db.query(`insert into forum_reports (kind, target_id, user_id) values ($1, $2, $3) on conflict do nothing`, [kind, id, userId]);
  const hidden = await db.query<{ topic_id?: string | number }>(
    `update ${TABLE[kind]} set status = 'hidden'
     where id = $1 and status = 'visible' and (select count(*) from forum_reports where kind = $2 and target_id = $1) >= ${REPORTS_TO_HIDE}
     returning ${kind === "reply" ? "topic_id" : "id"}`,
    [id, kind],
  );
  if (kind === "reply" && hidden.rows[0]) await refreshTopic(db, Number(hidden.rows[0].topic_id));
  return "ok";
}

export async function listHiddenForum(db: Db): Promise<HiddenForumItem[]> {
  const { rows } = await db.query<{ kind: ForumKind; id: string | number; topic_id: string | number; slug: string; game_name: string; title: string; body: string; reports: number; created_at: Date | string }>(
    `select 'topic' as kind, t.id, t.id as topic_id, t.slug, t.game_name, t.title, t.body, t.created_at,
       (select count(*)::int from forum_reports p where p.kind = 'topic' and p.target_id = t.id) as reports
     from forum_topics t where t.status = 'hidden'
     union all
     select 'reply', r.id, r.topic_id, t.slug, t.game_name, t.title, r.body, r.created_at,
       (select count(*)::int from forum_reports p where p.kind = 'reply' and p.target_id = r.id)
     from forum_replies r join forum_topics t on t.id = r.topic_id where r.status = 'hidden'
     order by created_at desc limit 200`,
  );
  return rows.map((r) => ({
    kind: r.kind,
    id: Number(r.id),
    topicId: Number(r.topic_id),
    slug: r.slug,
    gameName: r.game_name,
    title: r.title,
    excerpt: r.body.slice(0, 300),
    reports: r.reports,
    createdAt: ms(r.created_at),
  }));
}

export async function restoreForum(db: Db, kind: ForumKind, id: number): Promise<void> {
  await db.query(`delete from forum_reports where kind = $1 and target_id = $2`, [kind, id]);
  const { rows } = await db.query<{ topic_id?: string | number }>(
    `update ${TABLE[kind]} set status = 'visible' where id = $1 returning ${kind === "reply" ? "topic_id" : "id"}`,
    [id],
  );
  if (kind === "reply" && rows[0]) await refreshTopic(db, Number(rows[0].topic_id));
}

export async function adminDeleteForum(db: Db, kind: ForumKind, id: number): Promise<void> {
  await db.query(`delete from forum_reports where kind = $1 and target_id = $2`, [kind, id]);
  const { rows } = await db.query<{ topic_id?: string | number }>(
    `delete from ${TABLE[kind]} where id = $1 returning ${kind === "reply" ? "topic_id" : "id"}`,
    [id],
  );
  if (kind === "reply" && rows[0]) await refreshTopic(db, Number(rows[0].topic_id));
}

/** Só o autor do tópico marca (ou desmarca, com null) a resposta que resolveu; a resposta tem de ser do tópico e estar visível. */
export async function setSolution(db: Db, userId: string, topicId: number, replyId: number | null): Promise<"ok" | "forbidden" | "missing"> {
  const { rows } = await db.query<{ user_id: string | null; status: string; deleted: boolean }>(
    `select user_id, status, deleted from forum_topics where id = $1`,
    [topicId],
  );
  const t = rows[0];
  if (!t || t.deleted) return "missing";
  if (t.user_id !== userId || t.status !== "visible") return "forbidden";
  if (replyId !== null) {
    const r = await db.query(`select 1 from forum_replies where id = $1 and topic_id = $2 and status = 'visible'`, [replyId, topicId]);
    if (!r.rows.length) return "missing";
  }
  await db.query(`update forum_topics set solution_reply_id = $2 where id = $1`, [topicId, replyId]);
  return "ok";
}
