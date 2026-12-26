import type { Db } from "@/lib/conta/dados";
import type { PlatformFamily } from "@/lib/catalog/types";
import { parsePlatforms } from "./validar";

export async function getPlatforms(db: Db, userId: string): Promise<PlatformFamily[]> {
  const r = await db.query<{ platforms: string[] | null }>(`select platforms from profile_settings where user_id = $1`, [userId]);
  return parsePlatforms(r.rows[0]?.platforms ?? []);
}

export async function setPlatforms(db: Db, userId: string, platforms: PlatformFamily[]): Promise<void> {
  await db.query(
    `insert into profile_settings (user_id, platforms) values ($1, $2)
     on conflict (user_id) do update set platforms = excluded.platforms`,
    [userId, parsePlatforms(platforms)],
  );
}
