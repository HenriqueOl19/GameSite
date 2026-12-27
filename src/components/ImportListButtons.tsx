"use client";

import Link from "next/link";
import { useState } from "react";
import { listStore, replaceList, saveToList, type ListItem, type ListStatus } from "@/lib/browser/lista";
import { pickSummary } from "@/lib/browser/gameSummary";
import type { GameSummary } from "@/lib/catalog/types";

type SharedGame = GameSummary & { status: ListStatus };

/** Na lista compartilhada: juntar os jogos à minha lista ou substituí-la. */
export function ImportListButtons({ items }: { items: SharedGame[] }) {
  const [done, setDone] = useState(false);

  const merge = () => {
    const mine = listStore.get() ?? {};
    // Quem já está na minha lista mantém a situação que eu escolhi.
    for (const item of items) if (!mine[item.slug]) saveToList(item, item.status);
    setDone(true);
  };

  const replace = () => {
    if (!window.confirm("Substituir sua lista por esta? Os jogos da sua lista atual serão apagados.")) return;
    const now = Date.now();
    const next: Record<string, ListItem> = {};
    // A ordem do link vira a ordem da lista (o primeiro fica como o mais recente).
    items.forEach((item, i) => {
      next[item.slug] = { ...pickSummary(item), status: item.status, addedAt: now - i };
    });
    replaceList(next);
    setDone(true);
  };

  const button = "rounded-full px-5 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <button type="button" onClick={merge} className={`bg-brand-gradient text-zinc-950 ${button}`}>
        Juntar à minha lista
      </button>
      <button type="button" onClick={replace} className={`border border-white/15 bg-white/5 text-zinc-100 hover:border-violet-400/60 ${button}`}>
        Substituir a minha
      </button>
      <p role="status" className="text-sm text-emerald-300">
        {done && (
          <>
            Pronto!{" "}
            <Link href="/minha-lista" className="font-semibold underline hover:text-emerald-200">
              Ver minha lista
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
