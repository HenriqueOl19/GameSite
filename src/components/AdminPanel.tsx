"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listPath } from "@/lib/listas/slug";
import { StarsView } from "./Stars";

type HiddenReview = { id: number; slug: string; gameName: string; stars: number; body: string; reports: number; createdAt: number };
type HiddenList = { id: number; title: string; author: string; reports: number; updatedAt: number };
type HiddenForum = { kind: "topic" | "reply"; id: number; topicId: number; slug: string; gameName: string; title: string; excerpt: string; reports: number; createdAt: number };
type Tab = "avaliacoes" | "forum" | "listas";
type Item = { key: string; href: string; linkText: string; badge?: React.ReactNode; body: string; reports: number; createdAt: number; restore: () => Promise<Response>; remove: () => Promise<Response>; confirm: string };
type State = { status: "loading" } | { status: "denied" } | { status: "error" } | { status: "ok"; items: Item[] };

const date = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const btn = "rounded-full border px-3 py-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300";
const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const TABS: { id: Tab; label: string; url: string; toItems: (data: unknown) => Item[] }[] = [
  {
    id: "avaliacoes",
    label: "Avaliações",
    url: "/api/admin/avaliacoes",
    toItems: (data) =>
      (data as { hidden: HiddenReview[] }).hidden.map((r) => ({
        key: `r${r.id}`,
        href: `/jogo/${r.slug}`,
        linkText: r.gameName,
        badge: <StarsView value={r.stars} />,
        body: r.body,
        reports: r.reports,
        createdAt: r.createdAt,
        restore: () => post("/api/admin/avaliacoes", { id: r.id }),
        remove: () => fetch(`/api/admin/avaliacoes?id=${r.id}`, { method: "DELETE" }),
        confirm: `Apagar de vez a avaliação de ${r.gameName}?`,
      })),
  },
  {
    id: "forum",
    label: "Fórum",
    url: "/api/admin/forum",
    toItems: (data) =>
      (data as { hidden: HiddenForum[] }).hidden.map((f) => ({
        key: `${f.kind}${f.id}`,
        href: `/jogo/${f.slug}/forum/${f.topicId}`,
        linkText: `${f.gameName} — ${f.title || "[tópico apagado]"}`,
        badge: <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-zinc-200">{f.kind === "topic" ? "Tópico" : "Resposta"}</span>,
        body: f.excerpt,
        reports: f.reports,
        createdAt: f.createdAt,
        restore: () => post("/api/admin/forum", { kind: f.kind, id: f.id }),
        remove: () => fetch(`/api/admin/forum?kind=${f.kind}&id=${f.id}`, { method: "DELETE" }),
        confirm: f.kind === "topic" ? "Apagar de vez este tópico e as respostas dele?" : "Apagar de vez esta resposta?",
      })),
  },
  {
    id: "listas",
    label: "Listas",
    url: "/api/admin/listas",
    toItems: (data) =>
      (data as { hidden: HiddenList[] }).hidden.map((l) => ({
        key: `l${l.id}`,
        href: listPath(l.id, l.title),
        linkText: l.title,
        badge: <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-zinc-200">Lista de {l.author}</span>,
        body: "",
        reports: l.reports,
        createdAt: l.updatedAt,
        restore: () => post("/api/admin/listas", { id: l.id }),
        remove: () => fetch(`/api/admin/listas?id=${l.id}`, { method: "DELETE" }),
        confirm: `Apagar de vez a lista "${l.title}"?`,
      })),
  },
];

/** Revisão do que foi escondido por denúncias (só quem está em ADMIN_EMAILS). */
export function AdminPanel() {
  const [tab, setTab] = useState<Tab>("avaliacoes");
  const [state, setState] = useState<State>({ status: "loading" });
  const current = TABS.find((t) => t.id === tab)!;

  useEffect(() => {
    let alive = true;
    fetch(current.url, { cache: "no-store" })
      .then(async (res) => {
        if (!alive) return;
        if (res.status === 404 || res.status === 401) return setState({ status: "denied" });
        if (!res.ok) return setState({ status: "error" });
        const items = current.toItems(await res.json());
        if (alive) setState({ status: "ok", items });
      })
      .catch(() => alive && setState({ status: "error" }));
    return () => {
      alive = false;
    };
  }, [current]);

  const act = async (item: Item, kind: "restore" | "delete") => {
    if (kind === "delete" && !window.confirm(item.confirm)) return;
    const res = kind === "restore" ? await item.restore() : await item.remove();
    if (res.ok) setState((s) => (s.status === "ok" ? { status: "ok", items: s.items.filter((i) => i.key !== item.key) } : s));
  };

  if (state.status === "denied") return <p className="mt-6 text-zinc-300">Página não encontrada.</p>;

  return (
    <section className="mt-6">
      <div role="tablist" aria-label="O que revisar" className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => {
              if (t.id === tab) return;
              setTab(t.id);
              setState({ status: "loading" });
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300 ${tab === t.id ? "bg-white text-zinc-950" : "border border-white/15 text-zinc-200 hover:bg-white/10"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <h2 className="mt-6 font-display text-xl font-bold text-white">Escondidos por denúncias — {current.label}</h2>
      {state.status === "loading" && <div role="status" aria-label="Carregando" className="mt-4 h-32 animate-pulse rounded-2xl bg-zinc-800/60 motion-reduce:animate-none" />}
      {state.status === "error" && (
        <p role="alert" className="mt-4 text-rose-300">
          Não foi possível carregar agora.
        </p>
      )}
      {state.status === "ok" &&
        (state.items.length === 0 ? (
          <p className="mt-4 text-zinc-400">Nada para revisar.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {state.items.map((item) => (
              <li key={item.key} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <Link href={item.href} className="font-semibold text-white underline hover:text-cyan-200">
                    {item.linkText}
                  </Link>
                  {item.badge}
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
        ))}
    </section>
  );
}
