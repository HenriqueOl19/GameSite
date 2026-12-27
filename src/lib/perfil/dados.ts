import type { Db } from "@/lib/conta/dados";
import { parseGosto, serializeGosto, type Gosto } from "./gosto";

/** O gosto guardado na conta; null quando nunca foi salvo. */
export async function getTaste(db: Db, userId: string): Promise<Gosto | null> {
  const r = await db.query<{ taste: unknown }>(`select taste from profile_settings where user_id = $1`, [userId]);
  return parseGosto(r.rows[0]?.taste ?? null);
}

export async function setTaste(db: Db, userId: string, gosto: Gosto): Promise<void> {
  const clean = parseGosto(serializeGosto(gosto)) ?? gosto;
  await db.query(
    `insert into profile_settings (user_id, taste) values ($1, $2)
     on conflict (user_id) do update set taste = excluded.taste`,
    [userId, JSON.stringify(serializeGosto(clean))],
  );
}
