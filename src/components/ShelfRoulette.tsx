"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { saveToList, type ListItem } from "@/lib/browser/lista";
import { spinPlan } from "@/lib/lista/roleta";

const BTN =
  "pixel-corners border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-semibold text-zinc-100 hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";
const MAIN =
  "bg-brand-gradient pixel-corners px-4 py-1.5 text-sm font-bold text-zinc-950 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

const prefersReducedMotion = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** O cartucho que sai da estante: a capa vira o rótulo. `final` dá o "clique" de encaixe. */
function Cartridge({ item, final }: { item: ListItem; final: boolean }) {
  return (
    <div className={`relative w-28 shrink-0 ${final ? "animate-cartucho-encaixa" : "animate-cartucho-passa"}`}>
      {/* Topo do cartucho, com os sulcos. */}
      <div aria-hidden="true" className="mx-1 flex h-3 items-end justify-center gap-1 border-2 border-b-0 border-zinc-950 bg-zinc-600">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="h-1.5 w-1 bg-zinc-800" />
        ))}
      </div>
      <div className="border-2 border-zinc-950 bg-zinc-500 p-1.5 shadow-[4px_4px_0_0_#0d1230]">
        <div className="relative aspect-[3/4] w-full overflow-hidden border-2 border-zinc-950 bg-zinc-800">
          {item.coverUrl ? (
            <Image src={item.coverUrl} alt="" fill sizes="112px" className="object-cover" />
          ) : (
            <span className="flex h-full items-end p-1.5 text-xs font-bold text-zinc-200">{item.name}</span>
          )}
        </div>
      </div>
    </div>
  );
}

/** "Sortear um jogo": para quem não consegue escolher, a estante sorteia um jogo já comprado. */
export function ShelfRoulette({ items }: { items: ListItem[] }) {
  const [open, setOpen] = useState(false);
  const [frame, setFrame] = useState<{ item: ListItem; step: number } | null>(null);
  const [winner, setWinner] = useState<ListItem | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const last = useRef<string | undefined>(undefined);
  const headingId = useId();

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  if (items.length < 2) return null;

  function spin() {
    if (timer.current) clearTimeout(timer.current);
    const plan = spinPlan(items, Math.random, last.current);
    last.current = plan.winner.slug;
    setOpen(true);
    setWinner(null);
    if (prefersReducedMotion()) {
      setFrame({ item: plan.winner, step: 0 });
      setWinner(plan.winner);
      return;
    }
    const show = (k: number) => {
      setFrame({ item: plan.frames[k], step: k });
      if (k === plan.frames.length - 1) {
        setWinner(plan.winner);
        return;
      }
      timer.current = setTimeout(() => show(k + 1), plan.delays[k]);
    };
    show(0);
  }

  function close() {
    if (timer.current) clearTimeout(timer.current);
    setOpen(false);
    setFrame(null);
    setWinner(null);
  }

  return (
    <>
      {!open && (
        <button type="button" onClick={spin} className={`${BTN} flex items-center gap-2`}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="3" width="16" height="18" rx="1" />
            <circle cx="9" cy="9" r="1.2" fill="currentColor" />
            <circle cx="15" cy="15" r="1.2" fill="currentColor" />
            <circle cx="12" cy="12" r="1.2" fill="currentColor" />
          </svg>
          Sortear um jogo
        </button>
      )}
      {open && (
        <section aria-labelledby={headingId} className="mt-4 w-full panel p-4">
          <div className="flex items-start justify-between gap-3">
            <h4 id={headingId} className="font-menu text-lg font-semibold text-white">
              Roleta da estante
            </h4>
            <button type="button" onClick={close} aria-label="Fechar a roleta" className="p-1 text-zinc-400 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-5">
            <div className="grid h-48 w-32 place-items-center overflow-hidden">{frame && <Cartridge key={frame.step} item={frame.item} final={winner !== null} />}</div>
            <div className="min-w-0 flex-1">
              <p role="status" className="font-display text-lg font-bold text-white">
                {winner ? `Saiu ${winner.name}!` : "Sorteando…"}
              </p>
              {winner && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => saveToList(winner, "jogando")} className={MAIN}>
                    Começar a jogar
                  </button>
                  <button type="button" onClick={spin} className={BTN}>
                    Sortear de novo
                  </button>
                  <Link href={`/jogo/${winner.slug}`} className={BTN}>
                    Ver o jogo
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
