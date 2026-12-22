import "server-only";
import { unstable_cache } from "next/cache";
import { getEmAlta, getJogosComLojas, getSemprePopulares } from "@/lib/catalog/catalog";
import { getPrecos } from "./precos";
import type { Deal } from "./promocoesFiltro";

export const PROMO_REVALIDATE = 21600; // 6 horas
/** Lojas conferidas ao mesmo tempo (as respostas de cada loja ficam guardadas por 6 h). */
const CONCURRENCY = 10;

/** Ids da Steam dos destaques em promoção (lista pública, em reais). */
export function parseSteamSpecials(json: unknown): number[] {
  const items = (json as { specials?: { items?: unknown } } | null)?.specials?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((i) => {
    const it = i as { id?: unknown; discounted?: unknown; currency?: unknown };
    return typeof it.id === "number" && Number.isInteger(it.id) && it.discounted === true && it.currency === "BRL" ? [it.id] : [];
  });
}

async function steamSpecials(): Promise<number[]> {
  const res = await fetch("https://store.steampowered.com/api/featuredcategories?cc=br&l=portuguese", {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return [];
  return parseSteamSpecials(await res.json());
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

async function computePromocoes(): Promise<Deal[]> {
  const [alta, sempre, specials] = await Promise.allSettled([getEmAlta(80), getSemprePopulares(40), steamSpecials()]);
  const popular = [alta, sempre].flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const gameIds = [...new Set(popular.map((g) => g.id))];
  const games = await getJogosComLojas(gameIds, specials.status === "fulfilled" ? specials.value : []);
  const deals = await mapLimit(games, CONCURRENCY, async ({ game, storeIds }) => {
    const prices = (await getPrecos(storeIds).catch(() => [])).filter((p) => p.discountPercent > 0);
    return prices.length > 0 ? { game, prices } : null;
  });
  return deals.filter((d): d is Deal => d !== null);
}

/** Promoções da semana (guardadas por 6 h; uma lista vazia não é guardada). */
export function getPromocoes(): Promise<Deal[]> {
  return unstable_cache(
    async () => {
      const deals = await computePromocoes();
      if (deals.length === 0) throw new Error("sem promoções");
      return deals;
    },
    ["promocoes-v1"],
    { revalidate: PROMO_REVALIDATE },
  )().catch(() => [] as Deal[]);
}
