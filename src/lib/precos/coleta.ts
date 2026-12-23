import type { Db } from "@/lib/conta/dados";
import {
  markChecked,
  pruneWatches,
  recordPrices,
  staleWatches,
  touchListed,
  unwatchedListSlugs,
  watchGame,
  type Watch,
} from "./historico";
import type { StoreIds, StorePrice } from "./types";

export type CollectDeps = {
  /** Jogos populares (Em alta e sempre populares) com os ids das lojas. */
  popular: () => Promise<Watch[]>;
  /** Ids das lojas de um jogo pelo slug (para os jogos das listas), ou null. */
  lookup: (slug: string) => Promise<Watch | null>;
  prices: (ids: StoreIds) => Promise<StorePrice[]>;
  /** Relógio em ms, para o prazo. */
  now: () => number;
};
export type CollectResult = { seeded: number; checked: number; pruned: number; remaining: number };

const BATCH = 6;
const LIST_SEEDS_PER_RUN = 40;

/**
 * Coleta do dia: passa a acompanhar os populares e os jogos das listas, aposenta os esquecidos e grava o preço de hoje
 * dos acompanhados, dos mais atrasados primeiro, até o prazo (`deadline` no relógio de `deps.now`). O que faltar fica para amanhã.
 */
export async function collectDaily(db: Db, deps: CollectDeps, { today, deadline }: { today: string; deadline: number }): Promise<CollectResult> {
  let seeded = 0;
  try {
    for (const w of await deps.popular()) {
      await watchGame(db, w);
      seeded++;
    }
  } catch {
    // Sem os populares hoje: segue com os que já são acompanhados.
  }
  for (const slug of await unwatchedListSlugs(db, LIST_SEEDS_PER_RUN)) {
    const w = await deps.lookup(slug).catch(() => null);
    if (w) {
      await watchGame(db, w);
      seeded++;
    }
  }
  await touchListed(db);
  const pruned = await pruneWatches(db);

  let checked = 0;
  while (deps.now() < deadline) {
    const batch = await staleWatches(db, today, BATCH);
    if (batch.length === 0) break;
    await Promise.all(
      batch.map(async (w) => {
        const prices = await deps.prices(w.storeIds).catch(() => [] as StorePrice[]);
        await recordPrices(db, w.slug, prices, today);
        // Marca mesmo sem preço: tentar de novo hoje só repetiria a falha.
        await markChecked(db, w.slug, today);
        checked++;
      }),
    );
  }
  const remaining = (await staleWatches(db, today, 10_000)).length;
  return { seeded, checked, pruned, remaining };
}
