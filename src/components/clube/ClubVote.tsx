"use client";

import Image from "next/image";
import { useState } from "react";
import type { GameSummary } from "@/lib/catalog/types";
import { monthName } from "@/lib/clube/datas";
import { useMyClub, useSignIn } from "./useMyClub";

/** Votação do próximo mês: um voto, trocável; a porcentagem aparece depois de votar. */
export function ClubVote({ month, candidates }: { month: string; candidates: GameSummary[] }) {
  const [me, setMe, signedIn] = useMyClub();
  const signIn = useSignIn();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const results = me?.vote ? me.results : null;
  const total = results ? Object.values(results).reduce((a, b) => a + b, 0) : 0;

  async function vote(slug: string) {
    if (!signedIn) return signIn();
    setBusy(true);
    setError(false);
    try {
      const r = await fetch("/api/clube/voto", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug }) });
      if (!r.ok) throw new Error(String(r.status));
      const v = (await r.json()) as { vote: string; results: Record<string, number> };
      setMe({ member: me?.member ?? false, vote: v.vote, results: v.results });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <ul aria-label={`Candidatos de ${monthName(month)}`} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {candidates.map((c) => {
          const mine = me?.vote === c.slug;
          const pct = results && total > 0 ? Math.round(((results[c.slug] ?? 0) / total) * 100) : null;
          return (
            <li key={c.slug} className={`overflow-hidden rounded-2xl border ${mine ? "border-cyan-300/70" : "border-white/10"} bg-white/[0.03]`}>
              <div className="relative aspect-[3/4] bg-zinc-800">
                {c.coverUrl ? (
                  <Image src={c.coverUrl} alt="" fill sizes="(max-width: 640px) 90vw, 240px" className="object-cover" />
                ) : (
                  <span className="flex h-full items-end bg-gradient-to-br from-violet-900/60 via-zinc-800 to-zinc-900 p-3 text-sm text-zinc-200">{c.name}</span>
                )}
              </div>
              <div className="p-3">
                <p className="font-semibold text-white">{c.name}</p>
                {pct !== null && (
                  <div className="mt-2">
                    <div className="flex justify-between text-xs text-zinc-300">
                      <span>{mine ? "Seu voto" : " "}</span>
                      <span className="tabular-nums">{pct}%</span>
                    </div>
                    <div aria-hidden="true" className="mt-1 h-1.5 rounded-full bg-white/5">
                      <div className="bg-brand-gradient h-full rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )}
                {!mine && (
                  <button
                    type="button"
                    onClick={() => void vote(c.slug)}
                    disabled={busy}
                    aria-label={`Votar em ${c.name}`}
                    className="mt-3 w-full rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-semibold text-zinc-100 hover:border-violet-400/60 hover:bg-violet-500/10 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-300"
                  >
                    {me?.vote ? "Trocar para este" : "Votar"}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {error && (
        <p role="alert" className="mt-2 text-sm text-rose-300">
          Não deu para votar agora. Tente de novo.
        </p>
      )}
    </div>
  );
}
