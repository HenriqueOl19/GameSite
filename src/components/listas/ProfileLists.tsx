"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ListSummary } from "@/lib/listas/dados";
import { ListCard } from "./ListCard";

type State = { lists: ListSummary[]; liked: ListSummary[]; mine: boolean } | null;

/** Listas da pessoa no perfil; na própria conta também as Só eu e as curtidas. */
export function ProfileLists({ handle }: { handle: string }) {
  const [state, setState] = useState<State>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await fetch(`/api/listas?autor=${encodeURIComponent(handle)}`);
        const v = r.ok ? ((await r.json()) as { lists?: ListSummary[]; mine?: boolean }) : {};
        let liked: ListSummary[] = [];
        if (v.mine) {
          const m = await fetch("/api/listas?minhas=1");
          if (m.ok) liked = ((await m.json()) as { liked?: ListSummary[] }).liked ?? [];
        }
        if (alive) setState({ lists: v.lists ?? [], liked, mine: Boolean(v.mine) });
      } catch {
        if (alive) setState({ lists: [], liked: [], mine: false });
      }
    })();
    return () => {
      alive = false;
    };
  }, [handle]);
  if (!state || (state.lists.length === 0 && !state.mine)) return null;
  return (
    <section aria-labelledby="perfil-listas" className="space-y-6">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="perfil-listas" className="font-menu text-xl font-semibold text-white">
            Listas
          </h2>
          {state.mine && (
            <Link href="/listas/nova" className="text-sm font-semibold text-cyan-200 hover:text-white">
              Criar lista
            </Link>
          )}
        </div>
        {state.lists.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-400">Você ainda não criou listas.</p>
        ) : (
          <ul className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {state.lists.map((l) => (
              <li key={l.id}>
                <ListCard list={l} showPrivacy={state.mine} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {state.mine && state.liked.length > 0 && (
        <div>
          <h3 className="font-menu text-lg font-semibold text-white">Listas que curti</h3>
          <ul className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {state.liked.map((l) => (
              <li key={l.id}>
                <ListCard list={l} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
