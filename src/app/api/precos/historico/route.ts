import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { getHistory, saoPauloDay, summarize } from "@/lib/precos/historico";
import { GAME_SLUG } from "@/lib/catalog/slug";

const SLUG = GAME_SLUG;
const EMPTY = { since: null, points: [], summary: null };

/** Histórico de preços do jogo nos últimos 90 dias (?jogo=slug), com o resumo. A CDN guarda por 1 hora. */
export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("jogo") ?? "";
  if (!SLUG.test(slug) || slug.length > 120) return Response.json({ error: "jogo inválido" }, { status: 400 });
  const pool = getPool();
  if (!pool) return Response.json(EMPTY);
  try {
    const today = saoPauloDay(new Date());
    const history = await getHistory(pool as unknown as Db, slug, today);
    return Response.json(
      { ...history, summary: summarize(history.points, today) },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
    );
  } catch {
    return Response.json(EMPTY, { headers: { "Cache-Control": "no-store" } });
  }
}
