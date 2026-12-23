import "server-only";
import { getEmAlta, getJogo, getJogosComLojas, getSemprePopulares } from "@/lib/catalog/catalog";
import type { CollectDeps } from "./coleta";
import { getPrecos } from "./precos";

/** Dependências reais da coleta: IGDB para os jogos e as lojas para os preços. */
export function realDeps(): CollectDeps {
  return {
    popular: async () => {
      const [alta, sempre] = await Promise.allSettled([getEmAlta(80), getSemprePopulares(40)]);
      const games = [alta, sempre].flatMap((r) => (r.status === "fulfilled" ? r.value : []));
      const withStores = await getJogosComLojas([...new Set(games.map((g) => g.id))], []);
      return withStores.map(({ game, storeIds }) => ({ slug: game.slug, name: game.name, storeIds }));
    },
    lookup: async (slug) => {
      const game = await getJogo(slug);
      return game ? { slug: game.slug, name: game.name, storeIds: game.storeIds } : null;
    },
    prices: getPrecos,
    now: () => Date.now(),
  };
}
