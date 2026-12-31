"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useList } from "@/lib/browser/lista";
import { buildRecap, recapYears } from "@/lib/browser/retrospectiva";
import { useTimesToBeat } from "@/lib/browser/tempos";
import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { recapImageQuery } from "@/lib/retrospectiva/imagem";
import { ShareImageButton } from "./ShareImageButton";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const games = (n: number) => (n === 1 ? "1 jogo zerado" : `${n} jogos zerados`);

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="panel p-4">
      <dt className="text-sm text-zinc-400">{label}</dt>
      <dd className="mt-1 font-display text-2xl font-bold text-white">{value}</dd>
      {hint && <dd className="mt-1 text-xs text-zinc-500">{hint}</dd>}
    </div>
  );
}

function RankList({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section aria-label={title} className="panel p-5">
      <h3 className="font-menu text-lg font-semibold text-white">{title}</h3>
      <ol className="mt-4 space-y-3">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="flex justify-between text-sm">
              <span className="text-zinc-200">{r.label}</span>
              <span className="tabular-nums text-zinc-400">{r.count}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-white/5">
              <div className="bg-brand-gradient h-full rounded-full" style={{ width: `${(r.count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** De onde vêm as horas: Steam, tempo médio ou os dois. */
function hoursHint(r: { steamCount: number; withTime: number; games: unknown[] }): string {
  const avg = r.withTime - r.steamCount;
  const missing = r.games.length - r.withTime;
  const parts = [r.steamCount > 0 ? `${r.steamCount} pela Steam` : "", avg > 0 ? `${avg} pelo tempo médio` : ""].filter(Boolean);
  if (parts.length === 0) return "Pelo tempo médio para zerar";
  if (r.steamCount === r.games.length) return "Horas jogadas na Steam";
  return `${parts.join(", ")}${missing > 0 ? `; ${missing} sem tempo` : ""}`;
}

/** Retrospectiva do ano: lê a lista do navegador (funciona sem conta). */
export function Recap({ currentYear }: { currentYear: number }) {
  const list = useList();
  const [year, setYear] = useState(currentYear);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const items = list ? Object.values(list) : [];
  const recap = buildRecap(items, year, {});
  const times = useTimesToBeat(recap.games.map((g) => g.id));
  if (list === null) return <div role="status" aria-label="Carregando a retrospectiva" className="mt-8 h-64 animate-pulse rounded-sm bg-zinc-800/50 motion-reduce:animate-none" />;

  const r = buildRecap(items, year, times);
  const years = recapYears(items, currentYear);
  const maxMonth = Math.max(1, ...r.months);

  async function share() {
    const parts = [`Em ${r.year} eu zerei ${r.games.length === 1 ? "1 jogo" : `${r.games.length} jogos`}`];
    if (r.hours > 0) parts.push(`~${r.hours} h de jogo`);
    if (r.topGenres[0]) parts.push(`estilo favorito: ${r.topGenres[0].name}`);
    const text = `${parts.join(", ")}.`;
    const url = location.origin;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: `Minha retrospectiva ${r.year}`, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setMessage("Resumo copiado!");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setMessage(""), 2500);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) setMessage("Não foi possível compartilhar.");
    }
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-menu text-5xl font-semibold text-white sm:text-7xl">
          <span className="text-brand-gradient">{r.year}</span>
          <span className="sr-only"> nos jogos</span>
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-zinc-400">
            Ano
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          {r.games.length > 0 && (
            <ShareImageButton
              label="Imagem para o story"
              icon={
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <rect x="6" y="2" width="12" height="20" rx="2" />
                  <path d="M10 18h4" />
                </svg>
              }
              title={`Sua retrospectiva ${r.year}`}
              subtitle="No tamanho do story do Instagram. Também serve para o WhatsApp."
              src={`/api/og/retrospectiva?${recapImageQuery(r)}`}
              fileName={`retrospectiva-${r.year}-savepoint.png`}
              alt={`Prévia da sua retrospectiva ${r.year}`}
              shareTitle={`Minha retrospectiva ${r.year} no SavePoint`}
              aspect="aspect-[9/16]"
            />
          )}
          {r.games.length > 0 && (
            <button
              type="button"
              onClick={share}
              className="pixel-corners border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            >
              Compartilhar
            </button>
          )}
          <p role="status" className="text-sm text-emerald-300">
            {message}
          </p>
        </div>
      </div>

      {r.games.length === 0 ? (
        <div className="mt-8 rounded-sm border border-dashed border-white/15 bg-white/[0.03] p-8 text-center">
          <p className="text-zinc-300">Nenhum jogo zerado em {r.year}. Marque “Zerei” nos jogos da sua lista para montar a retrospectiva.</p>
          <Link href="/minha-lista" className="bg-brand-gradient mt-4 inline-block rounded-full px-5 py-2 text-sm font-bold text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
            Ir para a Minha lista
          </Link>
        </div>
      ) : (
        <>
          <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Zerados" value={games(r.games.length)} />
            <Stat label={r.steamCount > 0 ? "Horas jogadas" : "Horas estimadas"} value={r.hours > 0 ? `~${r.hours} h` : "—"} hint={hoursHint(r)} />
            <Stat label="Estilo favorito" value={r.topGenres[0]?.name ?? "—"} />
            <Stat label="Mês mais forte" value={r.busiestMonth ? MONTHS[r.busiestMonth.month - 1] : "—"} />
          </dl>

          <section aria-label="Jogos zerados por mês" className="mt-6 panel p-5">
            <h3 className="font-menu text-lg font-semibold text-white">Mês a mês</h3>
            <ol className="mt-4 grid h-32 grid-cols-12 items-end gap-1.5 sm:gap-3">
              {r.months.map((n, i) => (
                <li key={i} className="flex h-full flex-col items-center justify-end gap-1" title={`${MONTHS[i]}: ${games(n)}`}>
                  <span className="sr-only">{`${MONTHS[i]}: ${games(n)}`}</span>
                  {n > 0 && <span aria-hidden="true" className="text-xs tabular-nums text-zinc-300">{n}</span>}
                  <div aria-hidden="true" className={`w-full rounded-t ${n > 0 ? "bg-brand-gradient" : "bg-white/5"}`} style={{ height: n > 0 ? `${(n / maxMonth) * 80}%` : "4px" }} />
                  <span aria-hidden="true" className="text-[10px] text-zinc-500">{MONTHS[i].slice(0, 3)}</span>
                </li>
              ))}
            </ol>
          </section>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {r.topGenres.length > 0 && <RankList title="Estilos mais jogados" rows={r.topGenres.map((g) => ({ label: g.name, count: g.count }))} />}
            {r.topPlatforms.length > 0 && <RankList title="Plataformas" rows={r.topPlatforms.map((p) => ({ label: PLATFORM_LABEL[p.family], count: p.count }))} />}
          </div>

          <section aria-label={`Jogos zerados em ${r.year}`} className="mt-10">
            <h3 className="font-menu text-2xl font-semibold text-white">Zerados em {r.year}</h3>
            <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-8">
              {r.games.map((g) => (
                <li key={g.slug}>
                  <Link href={`/jogo/${g.slug}`} className="group block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-zinc-800 ring-1 ring-white/10 transition group-hover:ring-violet-400/60">
                      {g.coverUrl ? (
                        <Image src={g.coverUrl} alt={g.name} fill sizes="(max-width: 640px) 30vw, 140px" className="object-cover" />
                      ) : (
                        <span className="flex h-full items-end bg-zinc-800 p-2 text-xs text-zinc-200">{g.name}</span>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <p className="mt-12 text-xs text-zinc-500">Feita com a lista deste navegador. A data de jogos marcados como Zerei antes desta função é a de quando entraram na lista.</p>
    </div>
  );
}
