"use client";

import { useEffect, useState } from "react";
import { useGosto } from "@/lib/browser/gosto";
import { useList } from "@/lib/browser/lista";
import { useMyPlatforms } from "@/lib/browser/plataformas";
import type { GameSummary } from "@/lib/catalog/types";
import { avoids } from "@/lib/perfil/sugestoes";
import { GameRow } from "../GameRow";
import { NaoCurtiButton, useNaoCurti } from "./NaoCurti";

type Suggestion = { game: GameSummary; reason: string };
const MAX = 12;

/** "Para você": jogos parecidos com os que a pessoa marcou como amados, nos consoles dela. */
export function ParaVoceRow() {
  const gosto = useGosto();
  const list = useList();
  const mine = useMyPlatforms();
  const { dismiss, prompt } = useNaoCurti();
  const [found, setFound] = useState<{ key: string; suggestions: Suggestion[] } | null>(null);

  const loved = gosto?.amados.map((a) => a.slug) ?? [];
  const ready = gosto !== null && list !== null && mine !== null && loved.length > 0;
  // A lista entra só na hora de pedir: salvar um jogo não refaz a fileira.
  const key = ready ? `${loved.join(",")}|${mine.join(",")}` : "";

  useEffect(() => {
    if (!key) return;
    let alive = true;
    const [jogos, plataformas] = key.split("|").map((p) => (p ? p.split(",") : []));
    fetch("/api/match/parecidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jogos, excluir: Object.keys(list ?? {}), plataformas }),
    })
      .then((r) => (r.ok ? (r.json() as Promise<{ suggestions?: Suggestion[] }>) : { suggestions: [] }))
      .catch(() => ({ suggestions: [] as Suggestion[] }))
      .then((b) => alive && setFound({ key, suggestions: b.suggestions ?? [] }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!gosto || !found || found.key !== key) return null;
  const shown = found.suggestions.filter((s) => !avoids(gosto, s.game) && !gosto.naoCurti.includes(s.game.slug)).slice(0, MAX);
  return (
    <GameRow
      title="Para você"
      games={shown.map((s) => s.game)}
      captions={shown.map((s) => s.reason)}
      notice={prompt}
      actions={(game) => <NaoCurtiButton game={game} onClick={dismiss} />}
    />
  );
}
