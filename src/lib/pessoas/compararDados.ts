import type { Db } from "@/lib/conta/dados";
import type { ListStatus } from "@/lib/comunidade/perfil";
import { compareLists, type CompareResult, type SideItem } from "./comparar";
import { person, userByCode, type Person } from "./dados";

export type Comparison =
  | { status: "ok"; person: Person; result: CompareResult }
  | { status: "missing" | "hidden" | "self" };

type Row = { slug: string; status: ListStatus; game: { name?: unknown; coverUrl?: unknown }; stars: number | null };

async function side(db: Db, userId: string): Promise<SideItem[]> {
  const r = await db.query<Row>(
    `select li.slug, li.status, li.game, rv.stars
       from list_items li left join reviews rv on rv.user_id = li.user_id and rv.slug = li.slug and rv.status = 'visible'
      where li.user_id = $1 order by li.added_at desc, li.slug`,
    [userId],
  );
  return r.rows.map((row) => ({
    slug: row.slug,
    name: typeof row.game?.name === "string" ? row.game.name : row.slug,
    coverUrl: typeof row.game?.coverUrl === "string" ? row.game.coverUrl : null,
    status: row.status,
    ...(row.stars !== null ? { stars: Number(row.stars) } : {}),
  }));
}

/** Minha lista contra a de outra pessoa; só quando ela mostra a lista no perfil. */
export async function getComparison(db: Db, viewerId: string, code: string): Promise<Comparison> {
  const target = await userByCode(db, code);
  if (!target) return { status: "missing" };
  if (target.id === viewerId) return { status: "self" };
  const settings = await db.query<{ show_list: boolean }>(`select show_list from profile_settings where user_id = $1`, [target.id]);
  if (!settings.rows[0]?.show_list) return { status: "hidden" };
  const [mine, theirs, info] = await Promise.all([
    side(db, viewerId),
    side(db, target.id),
    db.query<{ image: string | null }>(`select image from "user" where id = $1`, [target.id]),
  ]);
  return { status: "ok", person: person(target.id, target.name, info.rows[0]?.image ?? null), result: compareLists(mine, theirs) };
}
