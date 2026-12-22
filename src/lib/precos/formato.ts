import type { PriceStore, StorePrice } from "./types";

/** Lojas com o menor preço (empates incluídos; grátis conta como 0). */
export function cheapest(prices: StorePrice[]): Set<PriceStore> {
  if (prices.length === 0) return new Set();
  const min = Math.min(...prices.map((p) => p.final));
  return new Set(prices.filter((p) => p.final === min).map((p) => p.store));
}

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatBRL = (cents: number) => BRL.format(cents / 100);

/**
 * Valor em reais digitado pela pessoa ("50", "49,90", "R$ 1.299,90", "49.9") em centavos.
 * Vazio: `null` (sem valor). Inválido, zero ou acima de R$ 99.999,99: `undefined`.
 */
export function parseBRL(input: string): number | null | undefined {
  let s = input.replace(/R\$/gi, "").replace(/\s/g, "");
  if (s === "") return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return undefined;
  const cents = Math.round(Number(s) * 100);
  return cents > 0 && cents <= 9_999_999 ? cents : undefined;
}
