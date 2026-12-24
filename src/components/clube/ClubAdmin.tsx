"use client";

import { useCallback, useEffect, useState } from "react";
import type { GameSummary } from "@/lib/catalog/types";
import { monthName } from "@/lib/clube/datas";

type AdminClub = { month: string; game: GameSummary | null; voting: { open: boolean; month: string; candidates: GameSummary[] } };

function Swap({ month, game, onDone }: { month: string; game: GameSummary; onDone: () => void }) {
  const [slug, setSlug] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function swap() {
    const r = await fetch("/api/admin/clube", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ month, old: game.slug, slug: slug.trim() }) }).catch(() => null);
    if (r?.ok) {
      setMsg({ ok: true, text: "Candidato trocado." });
      onDone();
    } else setMsg({ ok: false, text: r?.status === 404 ? "Jogo não encontrado." : "Não deu para trocar agora." });
  }
  return (
    <li className="py-3">
      <p className="font-semibold text-white">{game.name}</p>
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <label className="text-xs text-zinc-400">
          Trocar {game.name} por (endereço do jogo)
          <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="ex.: hollow-knight" className="mt-1 block w-56 rounded-lg border border-white/15 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100" />
        </label>
        <button type="button" onClick={() => void swap()} disabled={!slug.trim()} className="rounded-full border border-white/15 px-3 py-1.5 text-sm text-zinc-100 hover:bg-white/10 disabled:opacity-50">
          Trocar
        </button>
      </div>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`mt-1 text-sm ${msg.ok ? "text-emerald-300" : "text-rose-300"}`}>
          {msg.text}
        </p>
      )}
    </li>
  );
}

/** /admin: o jogo do mês e a troca de candidatos da votação aberta. Só aparece para quem é admin. */
export function ClubAdmin() {
  const [data, setData] = useState<AdminClub | null>(null);
  const load = useCallback(() => {
    fetch("/api/admin/clube", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<AdminClub>) : null))
      .then(setData)
      .catch(() => {});
  }, []);
  useEffect(load, [load]);
  if (!data) return null;
  return (
    <section aria-labelledby="admin-clube" className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h2 id="admin-clube" className="font-display text-xl font-bold text-white">
        Clube do jogo do mês
      </h2>
      <p className="mt-1 text-sm text-zinc-300">
        {data.game ? `Jogo de ${monthName(data.month)}: ${data.game.name}` : "Ainda sem jogo neste mês (é criado na primeira visita a /clube)."}
      </p>
      {data.voting.open && data.voting.candidates.length > 0 ? (
        <>
          <h3 className="mt-4 text-sm font-semibold text-zinc-200">Candidatos de {monthName(data.voting.month)}</h3>
          <ul className="divide-y divide-white/5">
            {data.voting.candidates.map((c) => (
              <Swap key={c.slug} month={data.voting.month} game={c} onDone={load} />
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-2 text-sm text-zinc-500">Os candidatos aparecem quando a votação abre, no dia 20.</p>
      )}
    </section>
  );
}
