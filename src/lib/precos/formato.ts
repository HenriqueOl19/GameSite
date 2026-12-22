import type { PriceStore, StorePrice } from "./types";

/** Lojas com o menor preço (empates incluídos; grátis conta como 0). */
export function cheapest(prices: StorePrice[]): Set<PriceStore> {
  if (prices.length === 0) return new Set();
  const min = Math.min(...prices.map((p) => p.final));
  return new Set(prices.filter((p) => p.final === min).map((p) => p.store));
}

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatBRL = (cents: number) => BRL.format(cents / 100);
