"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { LIST_STATUS_LABEL, removeFromList, saveToList, useList, type ListItem, type ListStatus } from "@/lib/browser/lista";
import { GameCard } from "./GameCard";
import { ShareListButton } from "./ShareListButton";

type Tab = "todos" | ListStatus;
const TABS: Tab[] = ["todos", "quero", "jogando", "zerei"];
const TAB_LABEL: Record<Tab, string> = { todos: "Todos", ...LIST_STATUS_LABEL };
const STATUSES = Object.keys(LIST_STATUS_LABEL) as ListStatus[];

function ListSkeleton() {
  return (
    <div role="status" aria-label="Carregando sua lista" className="mt-6">
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="h-9 w-28 animate-pulse rounded-full bg-zinc-800/70 motion-reduce:animate-none" />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((n) => (
          <div key={n} className="aspect-[3/4] animate-pulse rounded-xl bg-zinc-800/70 motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  );
}

function ListEntry({ item }: { item: ListItem }) {
  const selectId = useId();
  return (
    <li>
      <GameCard game={item} hideSave />
      <div className="mt-2 flex items-center gap-2">
        <label htmlFor={selectId} className="sr-only">
          Situação de {item.name}
        </label>
        <select
          id={selectId}
          value={item.status}
          onChange={(e) => saveToList(item, e.target.value as ListStatus)}
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-xs font-semibold text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {LIST_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => removeFromList(item.slug)}
          aria-label={`Remover ${item.name} da lista`}
          className="rounded-lg border border-white/10 px-2 py-1.5 text-xs font-semibold text-zinc-400 hover:border-rose-300/60 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          Remover
        </button>
      </div>
    </li>
  );
}

/** Conteúdo da página Minha lista: lê o localStorage no navegador. */
export function MyList() {
  const list = useList();
  const [tab, setTab] = useState<Tab>("todos");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();

  const note = (
    <p className="mt-10 text-xs text-zinc-500">A lista fica salva neste navegador. Em outro aparelho, a lista é outra.</p>
  );

  if (list === null) return <ListSkeleton />;

  const items = Object.values(list).sort((a, b) => b.addedAt - a.addedAt);
  if (items.length === 0) {
    return (
      <>
        <div className="mt-8 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-8 text-center">
          <p className="text-zinc-300">Sua lista está vazia. Use o ♡ nos jogos para salvar.</p>
          <Link
            href="/em-alta"
            className="bg-brand-gradient mt-4 inline-block rounded-full px-5 py-2 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            Ver jogos em alta
          </Link>
        </div>
        {note}
      </>
    );
  }

  const count = (t: Tab) => (t === "todos" ? items.length : items.filter((i) => i.status === t).length);
  const shown = tab === "todos" ? items : items.filter((i) => i.status === tab);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    let next = index + delta;
    if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    else if (!delta) return;
    e.preventDefault();
    next = (next + TABS.length) % TABS.length;
    setTab(TABS[next]);
    tabRefs.current[next]?.focus();
  };

  return (
    <>
      <div className="mt-6">
        <ShareListButton items={items} />
      </div>
      <div role="tablist" aria-label="Situação" className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t, i) => {
          const selected = t === tab;
          return (
            <button
              key={t}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${t}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(t)}
              onKeyDown={(e) => onKey(e, i)}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 ${
                selected ? "border-violet-400/70 bg-violet-500/20 text-white" : "border-white/10 bg-white/5 text-zinc-300 hover:text-white"
              }`}
            >
              {TAB_LABEL[t]} ({count(t)})
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${tab}`} className="mt-6">
        {shown.length === 0 ? (
          <p className="text-zinc-400">Nenhum jogo nesta situação.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            {shown.map((item) => (
              <ListEntry key={item.slug} item={item} />
            ))}
          </ul>
        )}
      </div>
      {note}
    </>
  );
}
