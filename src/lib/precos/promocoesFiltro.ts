import type { GameSummary, PlatformFamily } from "@/lib/catalog/types";
import type { PriceStore, StorePrice } from "./types";

/** Jogo em promoção: só os preços com desconto. */
export type Deal = { game: GameSummary; prices: StorePrice[] };
export type DealSort = "desconto" | "preco";
export const DEAL_SORTS: DealSort[] = ["desconto", "preco"];

/** Plataforma de cada loja. */
export const STORE_PLATFORM: Record<PriceStore, PlatformFamily> = {
  steam: "pc",
  gog: "pc",
  playstation: "playstation",
  xbox: "xbox",
  nintendo: "nintendo",
  "app-store": "mobile",
};

const byDiscount = (a: StorePrice, b: StorePrice) => b.discountPercent - a.discountPercent || a.final - b.final;
const byPrice = (a: StorePrice, b: StorePrice) => a.final - b.final || b.discountPercent - a.discountPercent;

/** Promoções da plataforma (todas: `null`), com a melhor oferta de cada jogo, na ordem pedida. */
export function filterDeals(deals: Deal[], platform: PlatformFamily | null, sort: DealSort): (Deal & { best: StorePrice })[] {
  const cmp = sort === "preco" ? byPrice : byDiscount;
  return deals
    .flatMap((d) => {
      const prices = platform ? d.prices.filter((p) => STORE_PLATFORM[p.store] === platform) : d.prices;
      if (prices.length === 0) return [];
      return [{ ...d, prices, best: [...prices].sort(cmp)[0] }];
    })
    .sort((a, b) => cmp(a.best, b.best));
}
