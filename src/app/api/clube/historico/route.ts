import { clubHistory } from "@/lib/clube/dados";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";

/** Jogos de cada mês do clube (para os selos "Membro do clube"). Público. */
export async function GET() {
  const pool = getPool();
  if (!pool) return Response.json({ games: [] });
  try {
    return Response.json({ games: await clubHistory(pool as unknown as Db) }, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } });
  } catch {
    return Response.json({ games: [] }, { status: 503 });
  }
}
