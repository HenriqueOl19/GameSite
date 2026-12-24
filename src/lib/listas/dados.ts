import { REPORTS_TO_HIDE } from "@/lib/avaliacoes/dados";
import { shortName } from "@/lib/avaliacoes/nome";
import type { GameSummary } from "@/lib/catalog/types";
import { profileHandle } from "@/lib/comunidade/handle";
import type { Db } from "@/lib/conta/dados";
import { cleanGame } from "@/lib/conta/itens";
import { titleSlug } from "./slug";

export type ListItemInput = { game: GameSummary; note: string };
export type ListInput = { title: string; description: string; numbered: boolean; isPublic: boolean; items: ListItemInput[] };
export type ListSummary = {
  id: number; slug: string; title: string; author: string; authorHandle: string; gameCount: number; likes: number;
  covers: (string | null)[]; isPublic: boolean; hidden: boolean; updatedAt: number;
};
export type ListDetail = ListSummary & {
  description: string; numbered: boolean; items: { game: GameSummary; note: string }[]; mine: boolean; likedByMe: boolean; createdAt: number;
};
export type HiddenList = { id: number; title: string; author: string; reports: number; updatedAt: number };

export const LISTS_PAGE = 24;
export const MAX_LISTS_PER_USER = 50;

type Row = {
  id: string | number; user_id: string; title: string; description: string; numbered: boolean; is_public: boolean; status: string;
  game_count: number; likes: number; created_at: Date | string; updated_at: Date | string; name: string | null; covers: (string | null)[] | null;
};

const ms = (d: Date | string) => new Date(d).getTime();
const COVERS = `(select coalesce(json_agg(c.game->>'coverUrl' order by c.position), '[]'::json) from (select game, position from community_list_items i where i.list_id = l.id order by position limit 4) c) as covers`;
const SELECT = `select l.*, u.name, ${COVERS} from community_lists l join "user" u on u.id = l.user_id`;
/** Visível para todo mundo: pública e não escondida. */
const VISIBLE = `l.is_public and l.status = 'visible'`;

function toSummary(r: Row): ListSummary {
  return {
    id: Number(r.id),
    slug: titleSlug(r.title),
    title: r.title,
    author: shortName(r.name ?? ""),
    authorHandle: profileHandle(r.name, r.user_id),
    gameCount: r.game_count,
    likes: r.likes,
    covers: (r.covers ?? []).map((c) => c ?? null),
    isPublic: r.is_public,
    hidden: r.status === "hidden",
    updatedAt: ms(r.updated_at),
  };
}

async function writeItems(db: Db, id: number, items: ListItemInput[]): Promise<void> {
  await db.query(`delete from community_list_items where list_id = $1`, [id]);
  const rows = items.flatMap((it, position) => {
    const game = cleanGame(it.game);
    return game ? [{ position, slug: game.slug, game, note: it.note }] : [];
  });
  if (rows.length === 0) return;
  await db.query(
    `insert into community_list_items (list_id, position, slug, game, note)
     select $1, x.position, x.slug, x.game, x.note from jsonb_to_recordset($2::jsonb) as x(position integer, slug text, game jsonb, note text)
     on conflict do nothing`,
    [id, JSON.stringify(rows)],
  );
  await db.query(`update community_lists set game_count = (select count(*) from community_list_items where list_id = $1) where id = $1`, [id]);
}

export async function countUserLists(db: Db, userId: string): Promise<number> {
  const r = await db.query<{ n: string | number }>(`select count(*) as n from community_lists where user_id = $1`, [userId]);
  return Number(r.rows[0]?.n ?? 0);
}

export async function createList(db: Db, userId: string, input: ListInput): Promise<number> {
  const r = await db.query<{ id: string | number }>(
    `insert into community_lists (user_id, title, description, numbered, is_public) values ($1, $2, $3, $4, $5) returning id`,
    [userId, input.title, input.description, input.numbered, input.isPublic],
  );
  const id = Number(r.rows[0].id);
  await writeItems(db, id, input.items);
  return id;
}

/** Só o dono edita. Editar não mostra de novo uma lista escondida por denúncias. */
export async function updateList(db: Db, userId: string, id: number, input: ListInput): Promise<boolean> {
  const r = await db.query<{ id: string | number }>(
    `update community_lists set title = $3, description = $4, numbered = $5, is_public = $6, updated_at = now() where id = $1 and user_id = $2 returning id`,
    [id, userId, input.title, input.description, input.numbered, input.isPublic],
  );
  if (r.rows.length === 0) return false;
  await writeItems(db, id, input.items);
  return true;
}

export async function deleteList(db: Db, userId: string, id: number): Promise<boolean> {
  const r = await db.query(`delete from community_lists where id = $1 and user_id = $2 returning id`, [id, userId]);
  return r.rows.length > 0;
}

/** A lista para quem lê: pública e visível, ou de quem é o dono (inclusive Só eu e escondida). */
export async function getList(db: Db, id: number, viewerId: string | null): Promise<ListDetail | null> {
  const r = await db.query<Row & { liked: boolean }>(
    `${SELECT.replace("from community_lists l", `, exists(select 1 from list_likes k where k.list_id = l.id and k.user_id = $2) as liked from community_lists l`)}
     where l.id = $1 and (${VISIBLE} or l.user_id = $2)`,
    [id, viewerId ?? ""],
  );
  const row = r.rows[0];
  if (!row) return null;
  const items = await db.query<{ game: GameSummary; note: string; slug: string }>(
    `select game, note, slug from community_list_items where list_id = $1 order by position`,
    [id],
  );
  return {
    ...toSummary(row),
    description: row.description,
    numbered: row.numbered,
    items: items.rows.map((i) => ({ game: { ...i.game, slug: i.slug }, note: i.note })),
    mine: viewerId !== null && row.user_id === viewerId,
    likedByMe: row.liked,
    createdAt: ms(row.created_at),
  };
}

/** "alta": curtidas dos últimos 30 dias, depois total; "novas": mais recentes. */
export async function browseLists(db: Db, opts: { tab: "alta" | "novas"; page: number }): Promise<{ lists: ListSummary[]; hasMore: boolean }> {
  const page = Math.max(1, Math.floor(opts.page));
  const order =
    opts.tab === "alta"
      ? `(select count(*) from list_likes k where k.list_id = l.id and k.created_at > now() - interval '30 days') desc, l.likes desc, l.created_at desc`
      : `l.created_at desc, l.id desc`;
  const r = await db.query<Row>(`${SELECT} where ${VISIBLE} order by ${order} limit $1 offset $2`, [LISTS_PAGE + 1, (page - 1) * LISTS_PAGE]);
  return { lists: r.rows.slice(0, LISTS_PAGE).map(toSummary), hasMore: r.rows.length > LISTS_PAGE };
}

export async function listsWithGame(db: Db, slug: string, limit = 6): Promise<ListSummary[]> {
  const r = await db.query<Row>(
    `${SELECT} where ${VISIBLE} and exists(select 1 from community_list_items i where i.list_id = l.id and i.slug = $1) order by l.likes desc, l.updated_at desc limit $2`,
    [slug, limit],
  );
  return r.rows.map(toSummary);
}

/** Listas de uma pessoa: quem é o dono vê também as Só eu e as escondidas. */
export async function listsOfUser(db: Db, userId: string, viewerId: string | null): Promise<ListSummary[]> {
  const own = viewerId === userId;
  const r = await db.query<Row>(`${SELECT} where l.user_id = $1 ${own ? "" : `and ${VISIBLE}`} order by l.updated_at desc limit ${MAX_LISTS_PER_USER}`, [userId]);
  return r.rows.map(toSummary);
}

export async function likedLists(db: Db, userId: string): Promise<ListSummary[]> {
  const r = await db.query<Row>(
    `${SELECT} join list_likes k on k.list_id = l.id and k.user_id = $1 where ${VISIBLE} order by k.created_at desc limit 50`,
    [userId],
  );
  return r.rows.map(toSummary);
}

/** Curtir/descurtir. Não vale na própria lista nem em lista que a pessoa não vê. */
export async function setLike(db: Db, userId: string, id: number, on: boolean): Promise<{ likes: number; liked: boolean } | "own" | "missing"> {
  const l = await db.query<{ user_id: string }>(`select user_id from community_lists l where l.id = $1 and ${VISIBLE}`, [id]);
  const owner = l.rows[0]?.user_id;
  if (!owner) return "missing";
  if (owner === userId) return "own";
  if (on) await db.query(`insert into list_likes (list_id, user_id) values ($1, $2) on conflict do nothing`, [id, userId]);
  else await db.query(`delete from list_likes where list_id = $1 and user_id = $2`, [id, userId]);
  const r = await db.query<{ likes: number }>(
    `update community_lists set likes = (select count(*) from list_likes where list_id = $1) where id = $1 returning likes`,
    [id],
  );
  return { likes: r.rows[0].likes, liked: on };
}

/** Denúncia: uma por pessoa; com 3, a lista some para os outros. */
export async function reportList(db: Db, userId: string, id: number): Promise<"ok" | "own" | "missing"> {
  const l = await db.query<{ user_id: string }>(`select user_id from community_lists where id = $1 and is_public`, [id]);
  const owner = l.rows[0]?.user_id;
  if (!owner) return "missing";
  if (owner === userId) return "own";
  await db.query(`insert into list_reports (list_id, user_id) values ($1, $2) on conflict do nothing`, [id, userId]);
  await db.query(
    `update community_lists set status = 'hidden' where id = $1 and (select count(*) from list_reports where list_id = $1) >= $2`,
    [id, REPORTS_TO_HIDE],
  );
  return "ok";
}

export async function listHiddenLists(db: Db): Promise<HiddenList[]> {
  const r = await db.query<{ id: string | number; title: string; name: string | null; reports: string | number; updated_at: Date | string }>(
    `select l.id, l.title, u.name, l.updated_at, (select count(*) from list_reports r where r.list_id = l.id) as reports
     from community_lists l join "user" u on u.id = l.user_id where l.status = 'hidden' order by l.updated_at desc limit 100`,
  );
  return r.rows.map((x) => ({ id: Number(x.id), title: x.title, author: shortName(x.name ?? ""), reports: Number(x.reports), updatedAt: ms(x.updated_at) }));
}

export async function restoreList(db: Db, id: number): Promise<void> {
  await db.query(`delete from list_reports where list_id = $1`, [id]);
  await db.query(`update community_lists set status = 'visible' where id = $1`, [id]);
}

export async function adminDeleteList(db: Db, id: number): Promise<void> {
  await db.query(`delete from community_lists where id = $1`, [id]);
}

/** Dono do perfil pelo código do handle (8 primeiros caracteres do id). */
export async function userIdByCode(db: Db, code: string): Promise<string | null> {
  const r = await db.query<{ id: string }>(`select id from "user" where lower(left(id, 8)) = $1 order by id limit 1`, [code]);
  return r.rows[0]?.id ?? null;
}

/** Listas públicas para o sitemap (as mais curtidas primeiro). */
export async function sitemapLists(db: Db, limit = 1000): Promise<{ id: number; title: string; updatedAt: number }[]> {
  const r = await db.query<{ id: string | number; title: string; updated_at: Date | string }>(
    `select l.id, l.title, l.updated_at from community_lists l where ${VISIBLE} order by l.likes desc, l.updated_at desc limit $1`,
    [limit],
  );
  return r.rows.map((x) => ({ id: Number(x.id), title: x.title, updatedAt: ms(x.updated_at) }));
}
