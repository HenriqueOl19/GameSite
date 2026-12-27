"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { cheapest, formatBRL } from "@/lib/precos/formato";
import { SUBSCRIPTION_LABEL, type PriceStore, type StorePrice, type Subscription } from "@/lib/precos/types";
import { ExternalLink } from "./ExternalStoreLink";

type State = { status: "loading" | "done"; prices: StorePrice[]; subscriptions: Subscription[] };
const PricesContext = createContext<State | null>(null);

/** Busca os preços do jogo uma vez (a rota tem cache de 6 h na CDN). */
export function PricesProvider({ slug, children }: { slug: string; children: ReactNode }) {
  const [state, setState] = useState<State>({ status: "loading", prices: [], subscriptions: [] });
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/precos?jogo=${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { prices?: StorePrice[]; subscriptions?: unknown };
        const subscriptions = Array.isArray(data.subscriptions)
          ? data.subscriptions.filter((s): s is Subscription => typeof s === "string" && Object.hasOwn(SUBSCRIPTION_LABEL, s))
          : [];
        return { prices: Array.isArray(data.prices) ? data.prices : [], subscriptions };
      })
      .catch(() => ({ prices: [] as StorePrice[], subscriptions: [] as Subscription[] }))
      .then((data) => {
        if (!cancelled) setState({ status: "done", ...data });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);
  return <PricesContext.Provider value={state}>{children}</PricesContext.Provider>;
}

const usePrices = () => useContext(PricesContext);

/** Preço de uma loja, abaixo do link. Sem provedor não mostra nada; sem preço, avisa. */
export function PriceTag({ store }: { store: PriceStore }) {
  const state = usePrices();
  if (!state) return null;
  if (state.status === "loading") {
    return <span data-testid={`price-loading-${store}`} aria-hidden="true" className="mt-1.5 block h-4 w-16 animate-pulse rounded bg-zinc-800/80 motion-reduce:animate-none" />;
  }
  const price = state.prices.find((p) => p.store === store);
  if (!price) {
    return (
      <p data-testid={`price-none-${store}`} className="mt-1.5 px-1 text-xs text-zinc-500">
        Sem informação de preço
      </p>
    );
  }
  const best = state.prices.length > 1 && cheapest(state.prices).has(store);
  return (
    <p data-testid={`price-${store}`} className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 px-1 text-sm">
      <span className="font-display font-bold text-white">{price.free ? "Grátis" : formatBRL(price.final)}</span>
      {price.discountPercent > 0 && (
        <>
          <s className="text-xs text-zinc-500">
            <span className="sr-only">de </span>
            {formatBRL(price.initial)}
          </s>
          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-bold text-emerald-300">-{price.discountPercent}%</span>
        </>
      )}
      {best && <span className="rounded-full bg-cyan-400/15 px-2 py-0.5 text-[11px] font-bold text-cyan-200">Menor preço</span>}
    </p>
  );
}

/** Lojas com preço que não vieram nos links do IGDB (ex.: Xbox achado pelo id). */
export function ExtraPriceStores({ known }: { known: string[] }) {
  const state = usePrices();
  if (!state || state.status !== "done") return null;
  return (
    <>
      {state.prices
        .filter((p) => !known.includes(p.store))
        .map((p) => (
          <li key={p.store}>
            <ExternalLink icon={p.store} label={p.label} url={p.url} />
            <PriceTag store={p.store} />
          </li>
        ))}
    </>
  );
}

export function PriceNote() {
  const state = usePrices();
  if (!state || state.prices.length === 0) return null;
  return <p className="mt-3 text-xs text-zinc-500">Preços das lojas brasileiras, atualizados a cada 6 horas. Podem mudar.</p>;
}

/** Selos "Incluso no Game Pass" / "Incluso no PS Plus Extra". */
export function SubscriptionBadges() {
  const state = usePrices();
  if (!state || state.subscriptions.length === 0) return null;
  return (
    <ul aria-label="Assinaturas" className="mt-4 flex flex-wrap gap-2">
      {state.subscriptions.map((s) => (
        <li key={s}>
          <SubscriptionBadge subscription={s} />
        </li>
      ))}
    </ul>
  );
}

const BADGE_STYLE: Record<Subscription, string> = {
  "game-pass": "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  "ps-plus": "border-amber-300/40 bg-amber-400/15 text-amber-100",
};

export function SubscriptionBadge({ subscription, short = false }: { subscription: Subscription; short?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 pixel-corners border px-3 py-1 text-xs font-bold ${BADGE_STYLE[subscription]}`}>
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
      {short ? SUBSCRIPTION_LABEL[subscription] : `Incluso no ${SUBSCRIPTION_LABEL[subscription]}`}
    </span>
  );
}
