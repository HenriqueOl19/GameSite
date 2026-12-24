"use client";

import { useEffect, useState } from "react";
import { useConta } from "@/lib/browser/conta";
import type { ListDetail } from "@/lib/listas/dados";
import { ListEditor } from "./ListEditor";

/** Carrega a lista (só o dono) e abre o editor. */
export function EditList({ id }: { id: number }) {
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
  if (conta.status !== "user") return <ListEditor />;
  if (list === undefined) return <div role="status" aria-label="Carregando a lista" className="mt-8 h-64 animate-pulse rounded-2xl bg-zinc-800/50 motion-reduce:animate-none" />;
  if (list === null) return <p className="mt-8 rounded-2xl border border-white/10 p-8 text-center text-zinc-400">Lista não encontrada ou não é sua.</p>;
  return (
    <ListEditor
      id={id}
      initial={{ title: list.title, description: list.description, numbered: list.numbered, isPublic: list.isPublic, items: list.items }}
    />
  );
}
