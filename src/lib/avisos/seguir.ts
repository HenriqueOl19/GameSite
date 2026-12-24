import type { Db } from "@/lib/conta/dados";

export type FollowedGame = { slug: string; name: string; coverUrl: string | null };

export async function follow(db: Db, userId: string, g: FollowedGame): Promise<void> {
  await db.query(
    `insert into game_follows (user_id, slug, name, cover_url) values ($1, $2, $3, $4)
     on conflict (user_id, slug) do update set name = excluded.name, cover_url = excluded.cover_url`,
    [userId, g.slug, g.name, g.coverUrl],
  );
}

export async function unfollow(db: Db, userId: string, slug: string): Promise<void> {
  await db.query(`delete from game_follows where user_id = $1 and slug = $2`, [userId, slug]);
}

export async function isFollowing(db: Db, userId: string, slug: string): Promise<boolean> {
  const r = await db.query(`select 1 from game_follows where user_id = $1 and slug = $2`, [userId, slug]);
  return r.rows.length > 0;
}

export async function listFollows(db: Db, userId: string): Promise<FollowedGame[]> {
  const r = await db.query<{ slug: string; name: string; cover_url: string | null }>(
    `select slug, name, cover_url from game_follows where user_id = $1 order by lower(name), slug`,
    [userId],
  );
  return r.rows.map((x) => ({ slug: x.slug, name: x.name, coverUrl: x.cover_url }));
}

/** Quem segue o jogo, menos quem causou o aviso. */
export async function followerIds(db: Db, slug: string, exceptUserId?: string): Promise<string[]> {
  const r = await db.query<{ user_id: string }>(
    `select user_id from game_follows where slug = $1 and ($2::text is null or user_id <> $2)`,
    [slug, exceptUserId ?? null],
  );
  return r.rows.map((x) => x.user_id);
}
