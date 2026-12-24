"use client";

import { useState } from "react";
import type { GameSummary } from "@/lib/catalog/types";
import { listStore, saveToList } from "@/lib/browser/lista";
import { useMyClub, useSignIn } from "./useMyClub";

const button =
  "bg-brand-gradient rounded-full px-5 py-2.5 text-sm font-bold text-zinc-950 transition-opacity hover:opacity-90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

/** "Entrar no clube": entra no mês e põe o jogo em Jogando (quem já zerou continua com Zerei). */
export function ClubJoin({ game }: { game: GameSummary }) {
  const [me, setMe, signedIn] = useMyClub();
  const signIn = useSignIn();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  if (!signedIn) {
    return (
      <button type="button" onClick={signIn} className={button}>
        Entrar para participar
      </button>
    );
  }
  if (me?.member) return <p className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-100"><span aria-hidden="true">✓</span><span>Você está no clube</span></p>;

  async function join() {
    setBusy(true);
    setError(false);
    try {
      const r = await fetch("/api/clube/entrar", { method: "POST" });
      if (!r.ok) throw new Error(String(r.status));
      const status = listStore.get()?.[game.slug]?.status;
      if (status !== "zerei" && status !== "jogando") saveToList(game, "jogando");
      setMe({ member: true, vote: me?.vote ?? null, results: me?.results ?? null });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={() => void join()} disabled={busy || me === null} className={button}>
        Entrar no clube
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-rose-300">
          Não deu para entrar agora. Tente de novo.
        </p>
      )}
    </div>
  );
}
