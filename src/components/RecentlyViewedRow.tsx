"use client";

import { clearRecent, useRecent } from "@/lib/browser/vistos";
import { GameCard } from "./GameCard";
import { RowScroller } from "./RowScroller";

/** Fileira da home com os últimos jogos abertos. Só no navegador e só com 1 jogo ou mais. */
export function RecentlyViewedRow() {
  const items = useRecent();
  if (!items || items.length === 0) return null;
  return (
    <section className="mt-12">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-3 font-display text-lg font-bold text-white sm:text-xl">
          <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
          Vistos recentemente
        </h2>
        <button
          type="button"
          onClick={clearRecent}
          aria-label="Limpar vistos recentemente"
          className="text-sm font-semibold text-zinc-400 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          Limpar
        </button>
      </div>
      <RowScroller>
        {items.map((game) => (
          <li key={game.slug} className="w-36 shrink-0 snap-start sm:w-40">
            <GameCard game={game} />
          </li>
        ))}
      </RowScroller>
    </section>
  );
}
