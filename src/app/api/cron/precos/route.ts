import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { collectDaily } from "@/lib/precos/coleta";
import { realDeps } from "@/lib/precos/coletaDeps";
import { saoPauloDay } from "@/lib/precos/historico";

export const maxDuration = 300;
/** Para de pegar jogos novos aos 240 s, com folga para terminar o lote em andamento. */
const BUDGET_MS = 240_000;

/** Coleta diária de preços, chamada pela Vercel Cron com "Authorization: Bearer $CRON_SECRET". */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET ausente" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "não autorizado" }, { status: 401 });
  const pool = getPool();
  if (!pool) return Response.json({ error: "sem banco" }, { status: 503 });
  const deps = realDeps();
  const result = await collectDaily(pool as unknown as Db, deps, { today: saoPauloDay(new Date()), deadline: deps.now() + BUDGET_MS });
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
