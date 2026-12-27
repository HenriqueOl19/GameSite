import { shortName } from "@/lib/avaliacoes/nome";
import type { Db } from "@/lib/conta/dados";
import type { ForumTag } from "@/lib/forum/tags";
import { profileHandle } from "./handle";
import { finishedTime, gameBadges, type Badge, type MotorItem } from "@/lib/conquistas/motor";

export type ProfileReview = { id: number; slug: string; gameName: string; stars: number; body: string; createdAt: number; helpful: number; coverUrl: string | null };
export type ProfileReply = { id: number; topicId: number; slug: string; gameName: string; topicTitle: string; body: string; spoiler: boolean; createdAt: number; helpful: number; solution: boolean };
export type ProfileStats = { reviews: number; averageStars: number | null; topics: number; replies: number; helpfulReceived: number; solutions: number };
export type ProfileTopic = { id: number; slug: string; gameName: string; title: string; tag: ForumTag; replies: number; solved: boolean; createdAt: number };
export type ListStatus = "zerei" | "jogando" | "pausado" | "desejo" | "quero";
export type ProfileGame = { slug: string; name: string; coverUrl: string | null };
export type ProfileList = {
  counts: Record<ListStatus, number>;
  finished: ProfileGame[];
  /** "Jogando agora": até 4, o mais recente primeiro. */
  playing: ProfileGame[];
  genres: { name: string; count: number }[];
};
export type Profile = {
  handle: string;
  name: string;
  image: string | null;
  memberSince: number;
  reviews: ProfileReview[];
  topics: ProfileTopic[];
  replies: ProfileReply[];
  stats: ProfileStats;
  /** null quando a pessoa não ligou "Mostrar minha lista no perfil público". */
  list: ProfileList | null;
  /** Selos de jogo conquistados; null com a lista escondida. */
  gameBadges: Badge[] | null;
  /** Meta do ano atual; null se a pessoa não ligou "Mostrar minha meta" ou não tem meta. */
  goal: { year: number; target: number; done: number } | null;
};

const LIMIT = 50;
const PLAYING_MAX = 4;

type ItemRow = {
  slug: string; status: ListStatus; added_at: string | number; finished_at: string | number | null; steam_minutes: string | number | null;
  updated_at?: Date | string;
  game: { id?: unknown; name?: string; coverUrl?: string | null; genres?: unknown; platformFamilies?: unknown; year?: unknown };
};
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

function toMotorItem(r: ItemRow): MotorItem {
  return {
    id: typeof r.game?.id === "number" ? r.game.id : 0,
    slug: r.slug,
    status: r.status,
    addedAt: Number(r.added_at),
    ...(r.finished_at !== null ? { finishedAt: Number(r.finished_at) } : {}),
    ...(r.steam_minutes !== null ? { steamMinutes: Number(r.steam_minutes) } : {}),
    genres: strings(r.game?.genres),
    platformFamilies: strings(r.game?.platformFamilies) as MotorItem["platformFamilies"],
    year: typeof r.game?.year === "number" ? r.game.year : null,
  };
}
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
  const users = await db.query<{ id: string; name: string | null; image: string | null; created: Date | string; show_list: boolean | null; show_goal: boolean | null }>(
    `select u.id, u.name, u.image, u."createdAt" as created, p.show_list, p.show_goal
     from "user" u left join profile_settings p on p.user_id = u.id
     where lower(left(u.id, 8)) = $1 order by u."createdAt" limit 1`,
    [code],
  );
  const u = users.rows[0];
  if (!u) return null;

  const [reviews, topics, replies, stats] = await Promise.all([
    // A capa vem do item da lista (quem avalia marcou "Zerei"); o jogo da avaliação já é público.
    db.query<{ id: string | number; slug: string; game_name: string; stars: number; body: string; created_at: Date | string; helpful: number; cover: string | null }>(
      `select r.id, r.slug, r.game_name, r.stars, r.body, r.created_at, li.game->>'coverUrl' as cover,
         (select count(*)::int from helpful_votes v where v.kind = 'review' and v.target_id = r.id) as helpful
       from reviews r left join list_items li on li.user_id = r.user_id and li.slug = r.slug
       where r.user_id = $1 and r.status = 'visible' order by r.id desc limit ${LIMIT}`,
      [u.id],
    ),
    db.query<{ id: string | number; slug: string; game_name: string; title: string; tag: ForumTag; reply_count: number; created_at: Date | string; solved: boolean }>(
      `select t.id, t.slug, t.game_name, t.title, t.tag, t.reply_count, t.created_at,
         exists (select 1 from forum_replies s where s.id = t.solution_reply_id and s.status = 'visible') as solved
       from forum_topics t where t.user_id = $1 and t.status = 'visible' and not t.deleted order by t.id desc limit ${LIMIT}`,
      [u.id],
    ),
    db.query<{ id: string | number; topic_id: string | number; slug: string; game_name: string; title: string; body: string; spoiler: boolean; created_at: Date | string; helpful: number; solution: boolean }>(
      `select r.id, r.topic_id, t.slug, t.game_name, t.title, r.body, r.spoiler, r.created_at,
         (select count(*)::int from helpful_votes v where v.kind = 'reply' and v.target_id = r.id) as helpful,
         coalesce(t.solution_reply_id = r.id, false) as solution
       from forum_replies r join forum_topics t on t.id = r.topic_id
       where r.user_id = $1 and r.status = 'visible' and t.status = 'visible' and not t.deleted order by r.id desc limit ${LIMIT}`,
      [u.id],
    ),
    db.query<{ reviews: number; avg: number | null; topics: number; replies: number; helpful: number; solutions: number }>(
      `select
         (select count(*)::int from reviews where user_id = $1 and status = 'visible') as reviews,
         (select avg(stars)::float8 from reviews where user_id = $1 and status = 'visible') as avg,
         (select count(*)::int from forum_topics where user_id = $1 and status = 'visible' and not deleted) as topics,
         (select count(*)::int from forum_replies where user_id = $1 and status = 'visible') as replies,
         (select count(*)::int from helpful_votes v where
            (v.kind = 'review' and v.target_id in (select id from reviews where user_id = $1 and status = 'visible')) or
            (v.kind = 'reply' and v.target_id in (select id from forum_replies where user_id = $1 and status = 'visible'))) as helpful,
         (select count(*)::int from forum_topics t join forum_replies r on r.id = t.solution_reply_id
            where r.user_id = $1 and r.status = 'visible' and t.user_id is distinct from $1) as solutions`,
      [u.id],
    ),
  ]);

  let list: ProfileList | null = null;
  let badges: Badge[] | null = null;
  let goal: Profile["goal"] = null;
  const needItems = Boolean(u.show_list || u.show_goal);
  const items = needItems
    ? await db.query<ItemRow>(`select slug, status, added_at, finished_at, steam_minutes, updated_at, game from list_items where user_id = $1 order by added_at desc`, [u.id])
    : { rows: [] as ItemRow[] };
  const motorItems = items.rows.map(toMotorItem);
  const now = Date.now();
  const year = new Date(now).getFullYear();
  const goalRows = needItems ? await db.query<{ year: number; target: number }>(`select year, target from user_goals where user_id = $1`, [u.id]) : { rows: [] };
  const goals: Record<number, number> = {};
  for (const r of goalRows.rows) goals[Number(r.year)] = Number(r.target);
  if (u.show_goal && goals[year]) {
    const done = motorItems.filter((i) => i.status === "zerei" && new Date(finishedTime(i)).getFullYear() === year).length;
    goal = { year, target: goals[year], done };
  }
  if (u.show_list) {
    const likes = await db.query<{ max: number | null }>(
      `select max(likes)::int as max from community_lists where user_id = $1 and is_public and status = 'visible'`,
      [u.id],
    );
    const clubGames = await db.query<{ month: string; slug: string }>(`select month, slug from club_months`);
    badges = gameBadges(motorItems, { now, goals, maxListLikes: likes.rows[0]?.max ?? 0, clubGames: clubGames.rows }).filter((b) => b.earned);
    const counts: Record<ListStatus, number> = { zerei: 0, jogando: 0, pausado: 0, desejo: 0, quero: 0 };
    for (const i of items.rows) if (i.status in counts) counts[i.status]++;
    const toGame = (i: ItemRow): ProfileGame => ({ slug: i.slug, name: String(i.game?.name ?? i.slug), coverUrl: typeof i.game?.coverUrl === "string" ? i.game.coverUrl : null });
    const finished = items.rows.filter((i) => i.status === "zerei").map(toGame);
    const playing = items.rows
      .filter((i) => i.status === "jogando")
      .sort((a, b) => (b.updated_at ? ms(b.updated_at) : 0) - (a.updated_at ? ms(a.updated_at) : 0))
      .slice(0, PLAYING_MAX)
      .map(toGame);
    const genreCount = new Map<string, number>();
    for (const i of items.rows) {
      if (!Array.isArray(i.game?.genres)) continue;
      for (const g of i.game.genres) if (typeof g === "string") genreCount.set(g, (genreCount.get(g) ?? 0) + 1);
    }
    // Mais frequentes primeiro; empate em ordem alfabética.
    const genres = [...genreCount]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "pt-BR"))
      .slice(0, 3);
    list = { counts, finished, playing, genres };
  }

  const s = stats.rows[0];
  return {
    handle: profileHandle(u.name, u.id),
    name: shortName(u.name ?? ""),
    image: u.image ?? null,
    memberSince: ms(u.created),
    reviews: reviews.rows.map((r) => ({
      id: Number(r.id), slug: r.slug, gameName: r.game_name, stars: Number(r.stars), body: r.body, createdAt: ms(r.created_at), helpful: r.helpful, coverUrl: r.cover ?? null,
    })),
    replies: replies.rows.map((r) => ({
      id: Number(r.id), topicId: Number(r.topic_id), slug: r.slug, gameName: r.game_name, topicTitle: r.title, body: r.body, spoiler: r.spoiler,
      createdAt: ms(r.created_at), helpful: r.helpful, solution: Boolean(r.solution),
    })),
    stats: {
      reviews: s.reviews,
      averageStars: s.avg === null || s.avg === undefined ? null : Math.round(Number(s.avg) * 10) / 10,
      topics: s.topics,
      replies: s.replies,
      helpfulReceived: s.helpful,
      solutions: s.solutions,
    },
    topics: topics.rows.map((t) => ({ id: Number(t.id), slug: t.slug, gameName: t.game_name, title: t.title, tag: t.tag, replies: Number(t.reply_count), solved: Boolean(t.solved), createdAt: ms(t.created_at) })),
    list,
    gameBadges: badges,
    goal,
  };
}
