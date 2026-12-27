"use client";

import { useEffect, useState } from "react";
import { useGosto } from "@/lib/browser/gosto";
import type { GameSummary } from "@/lib/catalog/types";
import { GameCard } from "./GameCard";
import { RowScroller } from "./RowScroller";

type Recommended = GameSummary & { reason: string };
const MIN_GAMES = 3;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section aria-labelledby="recomendados" className="mt-12">
      <h2 id="recomendados" className="mb-1 tab">
        Recomendados para você
      </h2>
      <p className="mb-4 text-sm text-zinc-500">Jogos bem avaliados dos estilos que mais aparecem na sua lista.</p>
      {children}
    </section>
  );
}

/** Fileira de recomendações pelo gosto da lista (sem conta). Com menos de 3 jogos, convida a salvar mais. */
export function Recommendations({ slugs }: { slugs: string[] }) {
  const gosto = useGosto();
  // Os estilos do perfil vão junto; mudar o perfil refaz o pedido.
  const profile = gosto && (gosto.gosta.length > 0 || gosto.evita.length > 0) ? JSON.stringify({ gosta: gosto.gosta, evita: gosto.evita }) : "";
  const key = [...slugs].sort().join(",") + (profile ? `|${profile}` : "");
  const enough = slugs.length >= MIN_GAMES;
  const [state, setState] = useState<{ key: string; games: Recommended[] | null }>({ key: "", games: null });
  useEffect(() => {
    if (!enough) return;
    let alive = true;
    fetch("/api/recomendacoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jogos: key.split("|")[0].split(","), ...(profile ? JSON.parse(profile) : {}) }) })
      .then((r) => (r.ok ? (r.json() as Promise<{ games?: Recommended[] }>) : { games: [] }))
      .catch(() => ({ games: [] as Recommended[] }))
      .then((b) => alive && setState({ key, games: Array.isArray(b.games) ? b.games : [] }));
    return () => {
      alive = false;
    };
  }, [key, enough, profile]);

  if (!enough)
    return (
      <Shell>
        <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-5 text-sm text-zinc-500">
          Salve pelo menos 3 jogos para receber recomendações pelo seu gosto.
        </p>
      </Shell>
    );
  const games = state.key === key && state.games ? state.games.filter((g) => !gosto?.naoCurti.includes(g.slug)) : null;
  if (games === null)
    return (
      <Shell>
        <div role="status" aria-label="Carregando recomendações" className="h-56 animate-pulse rounded-sm bg-zinc-800/50 motion-reduce:animate-none" />
      </Shell>
    );
  if (games.length === 0) return null;
  return (
    <Shell>
      <RowScroller>
        {games.map((g) => (
          <li key={g.slug} className="w-36 shrink-0 snap-start sm:w-40">
            <GameCard game={g} subtitle={g.reason} />
          </li>
        ))}
      </RowScroller>
    </Shell>
  );
}
