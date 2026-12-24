"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ListSummary } from "@/lib/listas/dados";
import { ListCard } from "./ListCard";

/** "Aparece nas listas": listas públicas da comunidade com este jogo. */
export function GameLists({ slug, gameName }: { slug: string; gameName: string }) {
  const [lists, setLists] = useState<ListSummary[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/listas?jogo=${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ lists?: ListSummary[] }>) : { lists: [] }))
      .then((v) => alive && setLists(Array.isArray(v.lists) ? v.lists : []))
      .catch(() => alive && setLists([]));
    return () => {
      alive = false;
    };
  }, [slug]);
  if (lists === null) return null;
  return (
    <section aria-labelledby="aparece-listas" className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="aparece-listas" className="flex items-center gap-3 font-display text-2xl font-bold text-white">
          <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
          Aparece nas listas
        </h2>
        <Link href="/listas/nova" className="text-sm font-semibold text-cyan-200 hover:text-white">
          Criar uma lista
        </Link>
      </div>
      {lists.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-5 text-sm text-zinc-400">
          {gameName} ainda não está em nenhuma lista da comunidade. Que tal começar uma?
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lists.map((l) => (
            <li key={l.id}>
              <ListCard list={l} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
