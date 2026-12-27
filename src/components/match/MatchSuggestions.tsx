"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { GameSummary } from "@/lib/catalog/types";
import { useList } from "@/lib/browser/lista";
import type { MatchState } from "@/lib/browser/match";
import { useGosto } from "@/lib/browser/gosto";
import { useMyPlatforms } from "@/lib/browser/plataformas";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";
import { avoids } from "@/lib/perfil/sugestoes";
import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { GameCard } from "../GameCard";
import { NaoCurtiButton, useNaoCurti } from "../comecar/NaoCurti";

type Suggestion = { game: GameSummary; reason: string };
type Load = { status: "loading" } | { status: "error" } | { status: "ok"; suggestions: Suggestion[] };

/** Jogos parecidos com os curtidos no Match, com o motivo de cada um. */
export function MatchSuggestions({ state, onBack }: { state: MatchState; onBack: () => void }) {
  const list = useList();
  const mine = useMyPlatforms() ?? [];
  const gosto = useGosto() ?? EMPTY_GOSTO;
  const { dismiss, prompt } = useNaoCurti();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const liked = state.liked.map((l) => l.slug);
  // Os jogos que a pessoa amou (na configuração) também servem de base para os parecidos.
  const sources = [...new Set([...liked, ...gosto.amados.map((a) => a.slug)])];
  const key = `${sources.join(",")}|${mine.join(",")}`;

  useEffect(() => {
    let alive = true;
    const [jogos, plataformas] = key.split("|").map((part) => (part ? part.split(",") : []));
    fetch("/api/match/parecidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jogos, excluir: state.seen, plataformas }),
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const body = (await r.json()) as { suggestions: Suggestion[] };
        if (alive) setLoad({ status: "ok", suggestions: body.suggestions });
      })
      .catch(() => alive && setLoad({ status: "error" }));
    return () => {
      alive = false;
    };
    // state.seen muda a cada carta; a busca só precisa refazer quando os curtidos ou os consoles mudam.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Quem entrou na lista depois (pelo coração do card) some da sugestão só na próxima vez: aqui fica marcado.
  const inList = list ?? {};
  const suggestions = load.status === "ok" ? load.suggestions.filter((s) => !avoids(gosto, s.game) && !gosto.naoCurti.includes(s.game.slug)) : [];

  return (
    <div className="mx-auto mt-8 max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-menu text-2xl font-semibold text-white sm:text-3xl">Jogos parecidos para você</h2>
          <p className="mt-1 text-zinc-400">
            Com base nos {sources.length === 1 ? "1 jogo" : `${sources.length} jogos`} que você curtiu
            {mine.length > 0 ? `, só nos seus consoles (${mine.map((f) => PLATFORM_LABEL[f]).join(", ")})` : ""}. Toque no coração para salvar.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onBack} className="pixel-corners border border-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
            Continuar arrastando
          </button>
          <Link href="/minha-lista" className="rounded-full px-2 py-2.5 text-sm font-semibold text-cyan-200 underline hover:text-white">
            Ver Minha lista
          </Link>
        </div>
      </div>

      {prompt && <div className="mt-6">{prompt}</div>}
      {load.status === "loading" && <div role="status" aria-label="Buscando jogos parecidos" className="mt-6 h-64 animate-pulse rounded-sm bg-zinc-800/60 motion-reduce:animate-none" />}
      {load.status === "error" && (
        <p role="alert" className="mt-6 text-rose-300">
          Não foi possível buscar jogos parecidos agora. Tente de novo em alguns minutos.
        </p>
      )}
      {load.status === "ok" && suggestions.length === 0 && (
        <p className="mt-6 panel p-5 text-zinc-300">Ainda não achamos jogos parecidos. Curta mais alguns e tente de novo.</p>
      )}
      {suggestions.length > 0 && (
        <ul aria-label="Jogos parecidos" className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
          {suggestions.map((s) => (
            <li key={s.game.slug}>
              <GameCard game={s.game} subtitle={inList[s.game.slug] ? "Na sua lista" : s.reason} />
              <NaoCurtiButton game={s.game} onClick={dismiss} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
