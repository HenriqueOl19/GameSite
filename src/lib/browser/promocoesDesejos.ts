"use client";

import { useEffect, useState } from "react";
import type { StorePrice } from "@/lib/precos/types";
import { useList } from "./lista";

/** Quantos jogos da lista de desejos são conferidos (os mais recentes). */
export const MAX_WISHLIST_CHECK = 30;

/** O maior desconto entre as lojas (empate: o menor preço); sem desconto, `null`. */
export function bestDeal(prices: StorePrice[]): StorePrice | null {
  let best: StorePrice | null = null;
  for (const p of prices) {
    if (p.discountPercent <= 0) continue;
    if (!best || p.discountPercent > best.discountPercent || (p.discountPercent === best.discountPercent && p.final < best.final)) best = p;
  }
  return best;
}

// Uma busca por jogo por visita ao site (a rota já tem cache de 6 h na CDN).
const pending = new Map<string, Promise<StorePrice[]>>();
function pricesOf(slug: string): Promise<StorePrice[]> {
  let p = pending.get(slug);
  if (!p) {
    p = fetch(`/api/precos?jogo=${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) return [];
        const data = (await res.json()) as { prices?: unknown };
        return Array.isArray(data.prices) ? (data.prices as StorePrice[]) : [];
      })
      .catch(() => {
        pending.delete(slug);
        return [];
      });
    pending.set(slug, p);
  }
  return p;
}

export type WishlistDeals = Record<string, StorePrice>;

/** Jogos da lista de desejos em promoção (slug → melhor oferta). `null` enquanto confere. */
export function useWishlistDeals(): WishlistDeals | null {
  const list = useList();
  const slugs = Object.values(list ?? {})
    .filter((i) => i.status === "desejo")
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, MAX_WISHLIST_CHECK)
    .map((i) => i.slug);
  const key = list === null ? null : slugs.join(",");
  const [state, setState] = useState<{ key: string; deals: WishlistDeals } | null>(null);

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const list = key.split(",");
    Promise.all(list.map(pricesOf)).then((all) => {
      if (cancelled) return;
      const deals: WishlistDeals = {};
      all.forEach((prices, i) => {
        const deal = bestDeal(prices);
        if (deal) deals[list[i]] = deal;
      });
      setState({ key, deals });
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (key === null) return null;
  if (key === "") return {};
  return state?.key === key ? state.deals : null;
}
