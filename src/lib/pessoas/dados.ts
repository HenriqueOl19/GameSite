import { shortName } from "@/lib/avaliacoes/nome";
import { notify } from "@/lib/avisos/dados";
import type { Db } from "@/lib/conta/dados";
import { profileHandle } from "@/lib/comunidade/handle";

/** Quantas pessoas cada um pode seguir (evita robôs seguindo todo mundo). */
export const MAX_FOLLOWING = 500;
export const FEED_DAYS = 30;
const FEED_LIMIT = 60;

export type FollowResult = "ok" | "self" | "missing" | "limit";
export type Person = { handle: string; name: string; image: string | null };
export type FeedKind = "zerou" | "avaliou" | "lista" | "topico";
export type FeedItem = {
  kind: FeedKind;
  at: number;
  who: Person;
  /** O que aparece em destaque: o jogo (zerou/avaliou), o título da lista ou do tópico. */
  title: string;
  href: string;
  coverUrl: string | null;
  stars?: number;
  /** O jogo do tópico. */
  gameName?: string;
};

export const person = (id: string, name: string | null, image: string | null): Person => ({ handle: profileHandle(name, id), name: shortName(name ?? ""), image });

export async function userByCode(db: Db, code: string): Promise<{ id: string; name: string | null } | null> {
  const r = await db.query<{ id: string; name: string | null }>(
    `select id, name from "user" where lower(left(id, 8)) = $1 order by "createdAt" limit 1`,
    [code],
  );
  return r.rows[0] ?? null;
}

export async function follow(db: Db, followerId: string, code: string): Promise<FollowResult> {
  const target = await userByCode(db, code);
  if (!target) return "missing";
  if (target.id === followerId) return "self";
  const count = await db.query<{ n: number }>(`select count(*)::int as n from user_follows where follower_id = $1`, [followerId]);
  if (Number(count.rows[0]?.n ?? 0) >= MAX_FOLLOWING) {
    const already = await db.query(`select 1 from user_follows where follower_id = $1 and followee_id = $2`, [followerId, target.id]);
    if (already.rows.length === 0) return "limit";
  }
  const added = await db.query(
    `insert into user_follows (follower_id, followee_id) values ($1, $2) on conflict do nothing returning 1`,
    [followerId, target.id],
  );
  if (added.rows.length > 0) {
    const me = await db.query<{ name: string | null; image: string | null }>(`select name, image from "user" where id = $1`, [followerId]);
    const who = person(followerId, me.rows[0]?.name ?? null, me.rows[0]?.image ?? null);
    // A chave fixa por pessoa: seguir, deixar de seguir e seguir de novo não manda outro aviso.
    await notify(db, target.id, { kind: "seguidor", key: `seguidor:${followerId}`, text: `${who.name} começou a seguir você`, href: `/u/${who.handle}`, image: who.image });
  }
  return "ok";
}

export async function unfollow(db: Db, followerId: string, code: string): Promise<void> {
  const target = await userByCode(db, code);
  if (target) await db.query(`delete from user_follows where follower_id = $1 and followee_id = $2`, [followerId, target.id]);
}

/** Seguidores do perfil e se quem está vendo já segue; null se o perfil não existe. */
export async function followState(db: Db, viewerId: string | null, code: string): Promise<{ followers: number; following: boolean } | null> {
  const target = await userByCode(db, code);
  if (!target) return null;
  const r = await db.query<{ followers: number; following: boolean }>(
    `select (select count(*)::int from user_follows where followee_id = $1) as followers,
            exists (select 1 from user_follows where followee_id = $1 and follower_id = $2) as following`,
    [target.id, viewerId ?? ""],
  );
  return { followers: Number(r.rows[0].followers), following: Boolean(r.rows[0].following) };
}

export async function getFollowing(db: Db, userId: string): Promise<Person[]> {
  const r = await db.query<{ id: string; name: string | null; image: string | null }>(
    `select u.id, u.name, u.image from user_follows f join "user" u on u.id = f.followee_id
      where f.follower_id = $1 order by f.created_at desc, u.id limit ${MAX_FOLLOWING}`,
    [userId],
  );
  return r.rows.map((u) => person(u.id, u.name, u.image));
}

type FeedRow = {
  kind: FeedKind; at: string | number; user_id: string; name: string | null; image: string | null;
  title: string; ref: string; cover: string | null; stars: number | null; game_name: string | null;
};

/**
 * O que as pessoas seguidas fizeram nos últimos 30 dias. Só o que já é público:
 * zerados só de quem mostra a lista no perfil; avaliações, listas e tópicos visíveis.
 */
export async function getFeed(db: Db, userId: string, now: number): Promise<FeedItem[]> {
  const since = now - FEED_DAYS * 86_400_000;
  const r = await db.query<FeedRow>(
    `with f as (select followee_id as id from user_follows where follower_id = $1)
     select x.*, u.name, u.image from (
       select 'zerou' as kind, li.finished_at as at, li.user_id, li.game->>'name' as title, li.slug as ref,
              li.game->>'coverUrl' as cover, null::int as stars, null as game_name
         from list_items li join profile_settings ps on ps.user_id = li.user_id and ps.show_list
        where li.user_id in (select id from f) and li.status = 'zerei' and li.finished_at > $2 and li.finished_at <= $3
       union all
       select 'avaliou', (extract(epoch from r.created_at) * 1000)::bigint, r.user_id, r.game_name, r.slug,
              li.game->>'coverUrl', r.stars, null
         from reviews r left join list_items li on li.user_id = r.user_id and li.slug = r.slug
        where r.user_id in (select id from f) and r.status = 'visible' and r.created_at > to_timestamp($2 / 1000.0)
       union all
       select 'lista', (extract(epoch from l.created_at) * 1000)::bigint, l.user_id, l.title, l.id::text,
              (select i.game->>'coverUrl' from community_list_items i where i.list_id = l.id order by i.position limit 1), null, null
         from community_lists l
        where l.user_id in (select id from f) and l.is_public and l.status = 'visible' and l.created_at > to_timestamp($2 / 1000.0)
       union all
       select 'topico', (extract(epoch from t.created_at) * 1000)::bigint, t.user_id, t.title, t.slug || '/forum/' || t.id,
              null, null, t.game_name
         from forum_topics t
        where t.user_id in (select id from f) and t.status = 'visible' and not t.deleted and t.created_at > to_timestamp($2 / 1000.0)
     ) x join "user" u on u.id = x.user_id
     order by x.at desc limit ${FEED_LIMIT}`,
    [userId, since, now],
  );
  return r.rows.map((row) => ({
    kind: row.kind,
    at: Number(row.at),
    who: person(row.user_id, row.name, row.image),
    title: row.title,
    href: row.kind === "lista" ? `/listas/${row.ref}` : `/jogo/${row.ref}`,
    coverUrl: row.cover ?? null,
    ...(row.stars !== null ? { stars: Number(row.stars) } : {}),
    ...(row.game_name !== null ? { gameName: row.game_name } : {}),
  }));
}
