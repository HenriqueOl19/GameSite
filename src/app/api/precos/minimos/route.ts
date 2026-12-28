import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { lowestNowFor, saoPauloDay } from "@/lib/precos/historico";
import { GAME_SLUG } from "@/lib/catalog/slug";

const SLUG = GAME_SLUG;

/** Dos jogos pedidos (?jogos=a,b,c), os que estão no menor preço dos últimos 90 dias. */
export async function GET(request: Request) {
  const slugs = (new URL(request.url).searchParams.get("jogos") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => SLUG.test(s) && s.length <= 120)
    .slice(0, 100);
  const pool = getPool();
  if (!pool || slugs.length === 0) return Response.json({ slugs: [] });
  try {
    return Response.json(
      { slugs: await lowestNowFor(pool as unknown as Db, slugs, saoPauloDay(new Date())) },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
    );
  } catch {
    return Response.json({ slugs: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
