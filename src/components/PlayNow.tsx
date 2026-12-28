"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { MOOD_LABEL, suggestNow, TIME_LABEL, type Mood, type TimeChoice } from "@/lib/browser/jogarAgora";
import { saveToList, type ListItem } from "@/lib/browser/lista";
import { useTimesToBeat } from "@/lib/browser/tempos";

const chip = (on: boolean) =>
  `pixel-corners border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 ${
    on ? "border-cyan-300/70 bg-cyan-400/15 text-white" : "border-white/15 bg-white/5 text-zinc-200 hover:border-violet-400/60"
  }`;

/** "O que jogar agora?": escolhe da própria fila pelo tempo que a pessoa tem e pelo clima. */
export function PlayNow({ items }: { items: ListItem[] }) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState<TimeChoice>("sem-pressa");
  const [mood, setMood] = useState<Mood>("qualquer");
  const [index, setIndex] = useState(0);
  const [now] = useState(() => Date.now());
  const pool = items.filter((i) => i.status === "quero" || i.status === "jogando" || i.status === "pausado");
  const times = useTimesToBeat(open ? pool.map((i) => i.id) : []);
  if (pool.length === 0) return null;

  const list = suggestNow(pool, times, time, mood, now);
  const current = list.length > 0 ? list[index % list.length] : null;
  const pick = (fn: () => void) => {
    fn();
    setIndex(0);
  };

  return (
    <section aria-label="O que jogar agora" className="mt-6 panel p-5">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between gap-3 text-left focus-visible:outline-2 focus-visible:outline-cyan-300">
        <span className="font-display text-lg font-bold text-white">O que jogar agora?</span>
        <span aria-hidden="true" className="text-sm text-cyan-200">{open ? "Fechar" : "Me ajude a escolher"}</span>
      </button>
      {open && (
        <div className="mt-4 space-y-4">
          <div>
            <p className="text-sm text-zinc-400">Quanto tempo você tem?</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(TIME_LABEL) as TimeChoice[]).map((t) => (
                <button key={t} type="button" aria-pressed={time === t} onClick={() => pick(() => setTime(t))} className={chip(time === t)}>
                  {TIME_LABEL[t]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm text-zinc-400">Qual o clima?</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(MOOD_LABEL) as Mood[]).map((m) => (
                <button key={m} type="button" aria-pressed={mood === m} onClick={() => pick(() => setMood(m))} className={chip(mood === m)}>
                  {MOOD_LABEL[m]}
                </button>
              ))}
            </div>
          </div>
          {current ? (
            <div className="flex gap-4 rounded-xl border border-white/10 bg-zinc-950/40 p-4">
              <Link href={`/jogo/${current.item.slug}`} className="relative block aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-lg bg-zinc-800">
                {current.item.coverUrl && <Image src={current.item.coverUrl} alt="" fill sizes="80px" className="object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-lg font-bold text-white">{current.item.name}</h3>
                <ul className="mt-1 space-y-0.5 text-sm text-zinc-300">
                  {current.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  {current.item.status === "quero" && (
                    <button type="button" onClick={() => saveToList(current.item, "jogando")} className="bg-brand-gradient rounded-full px-4 py-1.5 text-sm font-bold text-zinc-950 hover:opacity-90">
                      Começar a jogar
                    </button>
                  )}
                  {current.item.status === "pausado" && (
                    <button type="button" onClick={() => saveToList(current.item, "jogando")} className="bg-brand-gradient rounded-full px-4 py-1.5 text-sm font-bold text-zinc-950 hover:opacity-90">
                      Retomar
                    </button>
                  )}
                  <Link href={`/jogo/${current.item.slug}`} className="pixel-corners border border-white/15 px-4 py-1.5 text-sm text-zinc-100 hover:bg-white/10">
                    Ver jogo
                  </Link>
                  {list.length > 1 && (
                    <button type="button" onClick={() => setIndex((i) => i + 1)} className="rounded-full px-3 py-1.5 text-sm text-zinc-300 underline hover:text-white">
                      Outra sugestão
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-white/10 bg-zinc-950/40 p-4 text-sm text-zinc-300">Nada na sua lista combina com isso. Tente outro tempo ou clima.</p>
          )}
        </div>
      )}
    </section>
  );
}
