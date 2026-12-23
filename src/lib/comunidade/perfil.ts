import { shortName } from "@/lib/avaliacoes/nome";
import type { Db } from "@/lib/conta/dados";
import type { ForumTag } from "@/lib/forum/tags";
import { profileHandle } from "./handle";

export type ProfileReview = { id: number; slug: string; gameName: string; stars: number; body: string; createdAt: number; helpful: number };
export type ProfileTopic = { id: number; slug: string; gameName: string; title: string; tag: ForumTag; replies: number; solved: boolean; createdAt: number };
export type ListStatus = "zerei" | "jogando" | "desejo" | "quero";
export type ProfileList = { counts: Record<ListStatus, number>; finished: { slug: string; name: string; coverUrl: string | null }[] };
export type Profile = {
  handle: string;
  name: string;
  image: string | null;
  memberSince: number;
  reviews: ProfileReview[];
  topics: ProfileTopic[];
  /** null quando a pessoa não ligou "Mostrar minha lista no perfil público". */
  list: ProfileList | null;
};

const LIMIT = 50;
const ms = (d: Date | string) => new Date(d).getTime();

export async function getShowList(db: Db, userId: string): Promise<boolean> {
  const { rows } = await db.query<{ show_list: boolean }>(`select show_list from profile_settings where user_id = $1`, [userId]);
  return rows[0]?.show_list ?? false;
}

export async function setShowList(db: Db, userId: string, on: boolean): Promise<void> {
  await db.query(
    `insert into profile_settings (user_id, show_list) values ($1, $2) on conflict (user_id) do update set show_list = excluded.show_list`,
    [userId, on],
  );
}

/** Perfil público pelo código do handle: só o que já é público (avaliações e tópicos visíveis) e a lista se a pessoa ligou. */
export async function getProfile(db: Db, code: string): Promise<Profile | null> {
  const users = await db.query<{ id: string; name: string | null; image: string | null; created: Date | string; show_list: boolean | null }>(
    `select u.id, u.name, u.image, u."createdAt" as created, p.show_list
     from "user" u left join profile_settings p on p.user_id = u.id
     where lower(left(u.id, 8)) = $1 order by u."createdAt" limit 1`,
    [code],
  );
  const u = users.rows[0];
  if (!u) return null;

  const [reviews, topics] = await Promise.all([
    db.query<{ id: string | number; slug: string; game_name: string; stars: number; body: string; created_at: Date | string; helpful: number }>(
      `select r.id, r.slug, r.game_name, r.stars, r.body, r.created_at,
         (select count(*)::int from helpful_votes v where v.kind = 'review' and v.target_id = r.id) as helpful
       from reviews r where r.user_id = $1 and r.status = 'visible' order by r.id desc limit ${LIMIT}`,
      [u.id],
    ),
    db.query<{ id: string | number; slug: string; game_name: string; title: string; tag: ForumTag; reply_count: number; created_at: Date | string; solved: boolean }>(
      `select t.id, t.slug, t.game_name, t.title, t.tag, t.reply_count, t.created_at,
         exists (select 1 from forum_replies s where s.id = t.solution_reply_id and s.status = 'visible') as solved
       from forum_topics t where t.user_id = $1 and t.status = 'visible' and not t.deleted order by t.id desc limit ${LIMIT}`,
      [u.id],
    ),
  ]);

  let list: ProfileList | null = null;
  if (u.show_list) {
    const items = await db.query<{ slug: string; status: ListStatus; game: { name?: string; coverUrl?: string | null } }>(
      `select slug, status, game from list_items where user_id = $1 order by added_at desc`,
      [u.id],
    );
    const counts: Record<ListStatus, number> = { zerei: 0, jogando: 0, desejo: 0, quero: 0 };
    for (const i of items.rows) if (i.status in counts) counts[i.status]++;
    const finished = items.rows
      .filter((i) => i.status === "zerei")
      .map((i) => ({ slug: i.slug, name: String(i.game?.name ?? i.slug), coverUrl: typeof i.game?.coverUrl === "string" ? i.game.coverUrl : null }));
    list = { counts, finished };
  }

  return {
    handle: profileHandle(u.name, u.id),
    name: shortName(u.name ?? ""),
    image: u.image ?? null,
    memberSince: ms(u.created),
    reviews: reviews.rows.map((r) => ({ id: Number(r.id), slug: r.slug, gameName: r.game_name, stars: Number(r.stars), body: r.body, createdAt: ms(r.created_at), helpful: r.helpful })),
    topics: topics.rows.map((t) => ({ id: Number(t.id), slug: t.slug, gameName: t.game_name, title: t.title, tag: t.tag, replies: Number(t.reply_count), solved: Boolean(t.solved), createdAt: ms(t.created_at) })),
    list,
  };
}
