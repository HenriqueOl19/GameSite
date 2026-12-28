"use client";

import { useEffect, useState } from "react";
import { formatBRL } from "@/lib/precos/formato";
import type { StorePrice } from "@/lib/precos/types";

/** "Hoje a partir de R$ X na Loja": a loja mais barata agora (a rota tem cache de 6 h). Sem preço, nada. */
export function MenorPreco({ slug }: { slug: string }) {
  const [best, setBest] = useState<StorePrice | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/precos?jogo=${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ prices?: StorePrice[] }>) : { prices: [] }))
      .then((d) => {
        const prices = Array.isArray(d.prices) ? d.prices : [];
        if (alive && prices.length > 0) setBest(prices.reduce((a, b) => (b.final < a.final ? b : a)));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [slug]);
  if (!best) return null;
  if (best.free || best.final === 0) return <p className="text-sm font-semibold text-emerald-300">Grátis na {best.label}</p>;
  return (
    <p className="text-sm text-zinc-300">
      Hoje a partir de <span className="font-semibold text-white">{formatBRL(best.final)}</span> na {best.label}
      {best.discountPercent > 0 ? ` (-${best.discountPercent}%)` : ""}
    </p>
  );
}
