"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StarsView } from "./Stars";

type Hidden = { id: number; slug: string; gameName: string; stars: number; body: string; reports: number; createdAt: number };
type State = { status: "loading" } | { status: "denied" } | { status: "error" } | { status: "ok"; items: Hidden[] };

const date = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const btn = "rounded-full border px-3 py-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300";

/** Revisão das avaliações escondidas por denúncias (só quem está em ADMIN_EMAILS). */
export function AdminPanel() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/avaliacoes", { cache: "no-store" })
      .then(async (res) => {
        if (!alive) return;
        if (res.status === 404 || res.status === 401) return setState({ status: "denied" });
        if (!res.ok) return setState({ status: "error" });
        const body = (await res.json()) as { hidden: Hidden[] };
        setState({ status: "ok", items: body.hidden });
      })
      .catch(() => alive && setState({ status: "error" }));
    return () => {
      alive = false;
    };
  }, []);

  const act = async (item: Hidden, kind: "restore" | "delete") => {
    if (kind === "delete" && !window.confirm(`Apagar de vez a avaliação de ${item.gameName}?`)) return;
    const res =
      kind === "restore"
        ? await fetch("/api/admin/avaliacoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id }) })
        : await fetch(`/api/admin/avaliacoes?id=${item.id}`, { method: "DELETE" });
    if (res.ok) setState((s) => (s.status === "ok" ? { status: "ok", items: s.items.filter((i) => i.id !== item.id) } : s));
  };

  if (state.status === "loading") return <div role="status" aria-label="Carregando" className="mt-6 h-32 animate-pulse rounded-2xl bg-zinc-800/60 motion-reduce:animate-none" />;
  if (state.status === "denied") return <p className="mt-6 text-zinc-300">Página não encontrada.</p>;
  if (state.status === "error") return <p role="alert" className="mt-6 text-rose-300">Não foi possível carregar agora.</p>;

  return (
    <section className="mt-6" aria-labelledby="admin-escondidas">
      <h2 id="admin-escondidas" className="font-display text-xl font-bold text-white">
        Avaliações escondidas por denúncias
      </h2>
      {state.items.length === 0 ? (
        <p className="mt-4 text-zinc-400">Nada para revisar.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {state.items.map((item) => (
            <li key={item.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <Link href={`/jogo/${item.slug}`} className="font-semibold text-white underline hover:text-cyan-200">
                  {item.gameName}
                </Link>
                <StarsView value={item.stars} />
                <span className="text-zinc-500">{date(item.createdAt)}</span>
                <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-xs font-bold text-rose-200">
                  {item.reports} {item.reports === 1 ? "denúncia" : "denúncias"}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line text-zinc-200">{item.body}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => void act(item, "restore")} className={`${btn} border-emerald-400/40 text-emerald-100 hover:bg-emerald-500/15`}>
                  Restaurar
                </button>
                <button type="button" onClick={() => void act(item, "delete")} className={`${btn} border-rose-400/40 text-rose-100 hover:bg-rose-500/15`}>
                  Apagar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
