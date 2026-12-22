"use client";

import { useEffect, useState } from "react";
import type { StorePrice } from "@/lib/precos/types";
import { useList, type ListItem } from "./lista";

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

/** Aviso de um jogo da lista de desejos: em promoção, ou no preço-alvo da pessoa. */
export type WishlistAlert = { price: StorePrice; reason: "promo" | "alvo" };
export type WishlistDeals = Record<string, WishlistAlert>;
export type WishlistPrices = Record<string, StorePrice[]>;

/**
 * Com preço-alvo: avisa quando o menor preço de hoje chega nele (mesmo sem promoção).
 * Sem preço-alvo: avisa em qualquer desconto.
 */
export function wishlistAlerts(items: ListItem[], prices: WishlistPrices): WishlistDeals {
  const out: WishlistDeals = {};
  for (const item of items) {
    const list = prices[item.slug] ?? [];
    if (item.target) {
      const low = lowestPrice(list);
      if (low && low.final <= item.target) out[item.slug] = { price: low, reason: "alvo" };
    } else {
      const deal = bestDeal(list);
      if (deal) out[item.slug] = { price: deal, reason: "promo" };
    }
  }
  return out;
}

/** O menor preço de hoje entre as lojas. */
export function lowestPrice(prices: StorePrice[]): StorePrice | null {
  return prices.reduce<StorePrice | null>((a, p) => (!a || p.final < a.final ? p : a), null);
}

const wishlistItems = (list: Record<string, ListItem> | null) =>
  Object.values(list ?? {})
    .filter((i) => i.status === "desejo")
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, MAX_WISHLIST_CHECK);

/** Preços de hoje dos jogos da lista de desejos (slug → preços). `null` enquanto confere. */
export function useWishlistPrices(): WishlistPrices | null {
  const list = useList();
  const slugs = wishlistItems(list).map((i) => i.slug);
  const key = list === null ? null : slugs.join(",");
  const [state, setState] = useState<{ key: string; prices: WishlistPrices } | null>(null);

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const list = key.split(",");
    Promise.all(list.map(pricesOf)).then((all) => {
      if (cancelled) return;
      setState({ key, prices: Object.fromEntries(list.map((slug, i) => [slug, all[i]])) });
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (key === null) return null;
  if (key === "") return {};
  return state?.key === key ? state.prices : null;
}

/** Jogos da lista de desejos com aviso (slug → aviso). `null` enquanto confere. */
export function useWishlistDeals(): WishlistDeals | null {
  const list = useList();
  const prices = useWishlistPrices();
  if (prices === null) return null;
  return wishlistAlerts(wishlistItems(list), prices);
}
