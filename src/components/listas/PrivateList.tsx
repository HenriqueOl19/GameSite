"use client";

import { useEffect, useState } from "react";
import { useConta } from "@/lib/browser/conta";
import type { ListDetail } from "@/lib/listas/dados";
import { ListActions } from "./ListActions";
import { ListView } from "./ListView";

/** Lista que não está pública (Só eu ou escondida): só o dono vê, carregada no navegador. */
export function PrivateList({ id }: { id: number }) {
  const conta = useConta();
  const [list, setList] = useState<ListDetail | null | undefined>(undefined);
  useEffect(() => {
    if (conta.status !== "user") return;
    let alive = true;
    fetch(`/api/listas/${id}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ list: ListDetail }>) : null))
      .then((v) => alive && setList(v?.list ?? null))
      .catch(() => alive && setList(null));
    return () => {
      alive = false;
    };
  }, [id, conta.status]);

  const waiting = conta.status === "loading" || (conta.status === "user" && list === undefined);
  if (waiting) return <div role="status" aria-label="Carregando a lista" className="mt-10 h-64 animate-pulse rounded-2xl bg-zinc-800/50 motion-reduce:animate-none" />;
  if (!list)
    return (
      <div className="mt-10 rounded-2xl border border-dashed border-white/15 p-8 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Lista não encontrada</h1>
        <p className="mt-2 text-zinc-400">Ela pode ter sido excluída ou não é pública.</p>
      </div>
    );
  return <ListView list={list} actions={<ListActions id={list.id} title={list.title} likes={list.likes} games={list.items.map((i) => i.game)} />} />;
}
