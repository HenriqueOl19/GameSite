import "server-only";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { recordPrices, saoPauloDay, watchGame, type Watch } from "./historico";
import type { StorePrice } from "./types";

/** Visita a um jogo: passa a acompanhá-lo e grava o preço de hoje. Sem banco ou com erro, não faz nada. */
export async function rememberPrices(watch: Watch, prices: StorePrice[]): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  try {
    const db = pool as unknown as Db;
    await watchGame(db, watch);
    await recordPrices(db, watch.slug, prices, saoPauloDay(new Date()));
  } catch {
    // O histórico é extra: falhar aqui não pode afetar a página.
  }
}
