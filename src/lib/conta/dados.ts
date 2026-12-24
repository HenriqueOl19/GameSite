import type { GameSummary } from "@/lib/catalog/types";
import { MAX_CONTA_LISTA, MAX_CONTA_VISTOS, type ContaDados, type ContaItem, type ContaStatus, type ContaVisto } from "./itens";

/** O que usamos da conexão (pg Pool e PGlite têm a mesma forma). */
export type Db = { query: <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<{ rows: T[] }> };

type ItemRow = {
  slug: string; status: ContaStatus; added_at: string | number; target: number | null; game: GameSummary;
  finished_at: string | number | null; position: string | number | null; steam_minutes: string | number | null;
};
type VistoRow = { slug: string; viewed_at: string | number; game: GameSummary };

export const summary = (i: GameSummary): GameSummary => ({
  id: i.id,
  slug: i.slug,
  name: i.name,
  coverUrl: i.coverUrl,
  year: i.year,
  rating: i.rating,
  genres: i.genres,
  platformFamilies: i.platformFamilies,
});

export async function getDados(db: Db, userId: string): Promise<ContaDados> {
  const [lista, vistos] = await Promise.all([
    db.query<ItemRow>(`select slug, status, added_at, target, game, finished_at, position, steam_minutes from list_items where user_id = $1 order by added_at desc, slug`, [userId]),
    db.query<VistoRow>(`select slug, viewed_at, game from recent_views where user_id = $1 order by viewed_at desc limit ${MAX_CONTA_VISTOS}`, [userId]),
  ]);
  return {
    lista: lista.rows.map((r) => ({
      ...summary({ ...r.game, slug: r.slug }),
      status: r.status,
      addedAt: Number(r.added_at),
      ...(r.target ? { target: r.target } : {}),
      ...(r.finished_at !== null && r.finished_at !== undefined ? { finishedAt: Number(r.finished_at) } : {}),
      ...(r.position !== null && r.position !== undefined ? { position: Number(r.position) } : {}),
      ...(r.steam_minutes !== null && r.steam_minutes !== undefined ? { steamMinutes: Number(r.steam_minutes) } : {}),
    })),
    vistos: vistos.rows.map((r) => ({ ...summary({ ...r.game, slug: r.slug }), viewedAt: Number(r.viewed_at) })),
  };
}

export async function saveItemDb(db: Db, userId: string, item: ContaItem): Promise<void> {
  await db.query(
    `insert into list_items (user_id, slug, status, added_at, target, game, finished_at, position, steam_minutes) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     on conflict (user_id, slug) do update set status = excluded.status, target = excluded.target, game = excluded.game,
       finished_at = excluded.finished_at, position = excluded.position,
       steam_minutes = coalesce(excluded.steam_minutes, list_items.steam_minutes), updated_at = now()`,
    [userId, item.slug, item.status, item.addedAt, item.target ?? null, JSON.stringify(summary(item)), item.finishedAt ?? null, item.position ?? null, item.steamMinutes ?? null],
  );
}

export async function removeItemDb(db: Db, userId: string, slug: string): Promise<void> {
  await db.query(`delete from list_items where user_id = $1 and slug = $2`, [userId, slug]);
}

async function trimRecent(db: Db, userId: string): Promise<void> {
  await db.query(
    `delete from recent_views where user_id = $1 and slug not in
       (select slug from recent_views where user_id = $1 order by viewed_at desc limit ${MAX_CONTA_VISTOS})`,
    [userId],
  );
}

export async function recordRecentDb(db: Db, userId: string, v: ContaVisto): Promise<void> {
  await db.query(
    `insert into recent_views (user_id, slug, viewed_at, game) values ($1, $2, $3, $4)
     on conflict (user_id, slug) do update set viewed_at = greatest(recent_views.viewed_at, excluded.viewed_at), game = excluded.game`,
    [userId, v.slug, v.viewedAt, JSON.stringify(summary(v))],
  );
  await trimRecent(db, userId);
}

export async function clearRecentDb(db: Db, userId: string): Promise<void> {
  await db.query(`delete from recent_views where user_id = $1`, [userId]);
}

/**
 * 1º login neste navegador: o que está no navegador entra na conta. Jogo que já está na conta fica como está
 * (só ganha o preço-alvo do navegador se a conta não tiver um). Vistos: junta, fica a visita mais recente.
 */
export async function mergeDados(db: Db, userId: string, local: ContaDados): Promise<ContaDados> {
  const lista = local.lista.slice(0, MAX_CONTA_LISTA).map((i) => ({
    slug: i.slug,
    status: i.status,
    added_at: i.addedAt,
    target: i.target ?? null,
    game: summary(i),
    finished_at: i.finishedAt ?? null,
    position: i.position ?? null,
    steam_minutes: i.steamMinutes ?? null,
  }));
  if (lista.length > 0) {
    await db.query(
      `insert into list_items (user_id, slug, status, added_at, target, game, finished_at, position, steam_minutes)
       select $1, x.slug, x.status, x.added_at, x.target, x.game, x.finished_at, x.position, x.steam_minutes
       from jsonb_to_recordset($2::jsonb) as x(slug text, status text, added_at bigint, target integer, game jsonb, finished_at bigint, position bigint, steam_minutes bigint)
       on conflict (user_id, slug) do update set target = coalesce(list_items.target, excluded.target),
         steam_minutes = coalesce(excluded.steam_minutes, list_items.steam_minutes)`,
      [userId, JSON.stringify(lista)],
    );
  }
  const vistos = local.vistos.slice(0, MAX_CONTA_VISTOS).map((v) => ({ slug: v.slug, viewed_at: v.viewedAt, game: summary(v) }));
  if (vistos.length > 0) {
    await db.query(
      `insert into recent_views (user_id, slug, viewed_at, game)
       select $1, x.slug, x.viewed_at, x.game
       from jsonb_to_recordset($2::jsonb) as x(slug text, viewed_at bigint, game jsonb)
       on conflict (user_id, slug) do update set viewed_at = greatest(recent_views.viewed_at, excluded.viewed_at)`,
      [userId, JSON.stringify(vistos)],
    );
    await trimRecent(db, userId);
  }
  return getDados(db, userId);
}
