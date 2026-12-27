import { pruneNotices } from "@/lib/avisos/dados";
import { releaseAlerts, targetAlerts } from "@/lib/avisos/diario";
import { tasteAlerts } from "@/lib/avisos/gosto";
import { getLancadosEntre, getLancamentosDosEstilos } from "@/lib/catalog/catalog";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { collectDaily } from "@/lib/precos/coleta";
import { realDeps } from "@/lib/precos/coletaDeps";
import { saoPauloDay } from "@/lib/precos/historico";

export const maxDuration = 300;
/** Para de pegar jogos novos aos 200 s: sobra tempo para terminar o lote em andamento e mandar os avisos. */
const BUDGET_MS = 200_000;

/** Uma etapa dos avisos; a falha de uma não impede as outras (null no resumo). */
const step = (p: Promise<number>) => p.catch(() => null);

/**
 * Tarefa diária (Vercel Cron com "Authorization: Bearer $CRON_SECRET"): coleta os preços do dia e depois
 * manda os avisos de preço-alvo, de lançamento e do gosto (semanal) e apaga os avisos antigos.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET ausente" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "não autorizado" }, { status: 401 });
  const pool = getPool();
  if (!pool) return Response.json({ error: "sem banco" }, { status: 503 });
  const db = pool as unknown as Db;
  const deps = realDeps();
  const today = saoPauloDay(new Date());
  const result = await collectDaily(db, deps, { today, deadline: deps.now() + BUDGET_MS });
  const alvo = await step(targetAlerts(db, today));
  const lancamentos = await step(releaseAlerts(db, getLancadosEntre, today));
  const gosto = await step(tasteAlerts(db, getLancamentosDosEstilos, today));
  const apagados = await step(pruneNotices(db));
  return Response.json({ ...result, avisos: { alvo, lancamentos, gosto, apagados } }, { headers: { "Cache-Control": "no-store" } });
}
