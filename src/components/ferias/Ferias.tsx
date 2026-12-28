"use client";

import { isUnreleased } from "@/lib/catalog/lancamento";
import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { backlogOrder, useList } from "@/lib/browser/lista";
import { useTimesToBeatLoaded } from "@/lib/browser/tempos";
import { formatHours } from "@/lib/catalog/ficha";
import { MAX_HOURS } from "@/lib/catalog/filtros";
import { planVacation, remainingSeconds, type VacationItem } from "@/lib/ferias";

const HOURS = [1, 2, 3, 4, 5, 6, 8, 10];
const MAX_DAYS = 90;

const dayLabel = (a: number, b: number) => (a === b ? `Dia ${a}` : `Dias ${a}–${b}`);
const plural = (n: number) => (n === 1 ? "1 jogo" : `${n} jogos`);

function Cover({ item }: { item: VacationItem }) {
  return (
    <span className="pixel-corners relative block h-14 w-10 shrink-0 overflow-hidden bg-zinc-800">
      {item.coverUrl && <Image src={item.coverUrl} alt="" fill sizes="40px" className="object-cover" />}
    </span>
  );
}

/** Quanto da fila dá para zerar em X dias de folga, jogando Y horas por dia. */
export function Ferias() {
  const list = useList();
  const [days, setDays] = useState(7);
  const [hours, setHours] = useState(3);
  const [withPlaying, setWithPlaying] = useState(true);
  const id = useId();

  const all = Object.values(list ?? {});
  const byNewest = (a: { addedAt: number }, b: { addedAt: number }) => b.addedAt - a.addedAt;
  // Já começados: os que está jogando, depois os pausados.
  const playing = [...all.filter((i) => i.status === "jogando").sort(byNewest), ...all.filter((i) => i.status === "pausado").sort(byNewest)];
  // Jogo que ainda não saiu não entra no plano das férias.
  const queue = backlogOrder(all.filter((i) => i.status === "quero" && !isUnreleased(i)));
  const ordered = [...(withPlaying ? playing : []), ...queue];
  const times = useTimesToBeatLoaded(ordered.map((i) => i.id));

  if (list === null) return <div role="status" aria-label="Carregando" className="mt-8 h-40 animate-pulse rounded-sm bg-zinc-800/60 motion-reduce:animate-none" />;
  if (playing.length + queue.length === 0) {
    return (
      <div className="mt-8 panel p-6">
        <p className="text-zinc-300">Sua fila está vazia. Salve jogos como “Quero jogar” e volte aqui para montar o plano.</p>
        <Link href="/em-alta" className="mt-3 inline-block text-sm font-semibold text-cyan-300 hover:text-cyan-200">
          Ver jogos em alta
        </Link>
      </div>
    );
  }

  const safeDays = Math.min(MAX_DAYS, Math.max(1, Math.round(days) || 1));
  const items: VacationItem[] = ordered.map((i) => ({
    slug: i.slug,
    name: i.name,
    coverUrl: i.coverUrl,
    seconds: remainingSeconds(times?.[i.id] ?? null, i.status !== "quero" ? i.steamMinutes : undefined),
  }));
  const plan = times ? planVacation(items, safeDays, hours) : null;
  const leftoverHours = plan ? Math.floor(plan.leftover / 3600) : 0;
  const shortLimit = [...MAX_HOURS].reverse().find((h) => h <= leftoverHours);
  const field = "mt-1 w-full rounded-md border border-white/15 bg-zinc-900 px-3 py-2 text-white focus-visible:outline-2 focus-visible:outline-cyan-300";

  return (
    <>
      <form onSubmit={(e) => e.preventDefault()} className="mt-6 grid max-w-2xl gap-4 panel p-4 sm:grid-cols-2 sm:p-5">
        <div>
          <label htmlFor={`${id}-dias`} className="text-sm font-semibold text-zinc-200">
            Dias de folga
          </label>
          <input
            id={`${id}-dias`}
            type="number"
            min={1}
            max={MAX_DAYS}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className={field}
          />
        </div>
        <div>
          <label htmlFor={`${id}-horas`} className="text-sm font-semibold text-zinc-200">
            Horas por dia
          </label>
          <select id={`${id}-horas`} value={hours} onChange={(e) => setHours(Number(e.target.value))} className={field}>
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {h} h
              </option>
            ))}
          </select>
        </div>
        {playing.length > 0 && (
          <label className="flex items-center gap-2 text-sm text-zinc-300 sm:col-span-2">
            <input type="checkbox" checked={withPlaying} onChange={(e) => setWithPlaying(e.target.checked)} className="h-4 w-4 accent-cyan-300" />
            Começar pelos jogos que estou jogando ou pausei
          </label>
        )}
      </form>

      {plan === null ? (
        <div role="status" aria-label="Calculando" className="mt-8 h-40 animate-pulse rounded-sm bg-zinc-800/60 motion-reduce:animate-none" />
      ) : (
        <section className="mt-8" aria-live="polite">
          <h2 className="font-menu text-2xl font-semibold text-white">
            Dá para zerar {plural(plan.scheduled.length)} em {safeDays === 1 ? "1 dia" : `${safeDays} dias`}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            São {safeDays * hours} h de jogo, pelo tempo médio para zerar
            {withPlaying && playing.some((p) => p.steamMinutes) ? " (descontando o que você já jogou na Steam)" : ""}.
          </p>

          <ol aria-label="Plano das férias" className="mt-5 max-w-2xl space-y-2">
            {plan.scheduled.map((s) => (
              <li key={s.item.slug} className="flex items-center gap-4 panel px-4 py-2.5">
                <span className="w-20 shrink-0 text-sm font-semibold text-cyan-200">{dayLabel(s.startDay, s.endDay)}</span>
                <Cover item={s.item} />
                <Link href={`/jogo/${s.item.slug}`} className="min-w-0 flex-1 truncate font-semibold text-white hover:text-cyan-200">
                  {s.item.name}
                </Link>
                <span className="shrink-0 text-sm text-zinc-400">{formatHours(s.item.seconds ?? 0)}</span>
              </li>
            ))}
            {plan.partial && (
              <li className="flex items-center gap-4 border border-dashed border-white/15 px-4 py-2.5">
                <span className="w-20 shrink-0 text-sm font-semibold text-zinc-400">
                  {dayLabel(plan.partial.startDay, safeDays)}
                </span>
                <Cover item={plan.partial.item} />
                <span className="min-w-0 flex-1">
                  <Link href={`/jogo/${plan.partial.item.slug}`} className="block truncate font-semibold text-zinc-200 hover:text-cyan-200">
                    {plan.partial.item.name}
                  </Link>
                  <span className="mt-1 block h-1.5 w-full max-w-48 bg-white/10" aria-hidden="true">
                    <span className="block h-full bg-cyan-300/70" style={{ width: `${Math.round(plan.partial.progress * 100)}%` }} />
                  </span>
                </span>
                <span className="shrink-0 text-sm text-zinc-400">chega a {Math.round(plan.partial.progress * 100)}%</span>
              </li>
            )}
          </ol>

          {plan.leftover > 0 && (
            <p className="mt-4 text-sm text-zinc-300">
              Sobram {leftoverHours} h.{" "}
              {shortLimit && (
                <Link href={`/busca?duracao=${shortLimit}`} className="font-semibold text-cyan-300 hover:text-cyan-200">
                  Ver jogos de até {shortLimit} h
                </Link>
              )}
            </p>
          )}
          {plan.skipped.length > 0 && (
            <p className="mt-4 max-w-2xl text-sm text-zinc-500">
              Fora da conta: {plan.skipped.map((s) => `${s.item.name} (${s.reason === "sem-fim" ? "não tem fim" : "sem tempo médio"})`).join(", ")}.
            </p>
          )}
        </section>
      )}
    </>
  );
}
