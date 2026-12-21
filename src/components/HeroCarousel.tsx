"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import type { TrendingGame } from "@/lib/catalog/catalog";
import { resizeIgdbUrl } from "@/lib/catalog/images";
import { RatingBadge } from "./GameCard";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia?.(REDUCED_MOTION);
  mq?.addEventListener?.("change", onChange);
  return () => mq?.removeEventListener?.("change", onChange);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia?.(REDUCED_MOTION).matches ?? false,
    () => false,
  );
}

function PauseIcon({ paused }: { paused: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="currentColor">
      {paused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h4v14H7zM13 5h4v14h-4z" />}
    </svg>
  );
}

export function HeroCarousel({ games, intervalMs = 6000 }: { games: TrendingGame[]; intervalMs?: number }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const reducedMotion = useReducedMotion();
  // Foco vindo de um clique do mouse não pausa: só o foco do teclado pausa a troca.
  const pointerDown = useRef(false);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const moveFocusToLink = useRef(false);

  const count = games.length;
  const autoplay = count > 1 && !reducedMotion && !hovered && !focused && !userPaused;

  useEffect(() => {
    if (!autoplay) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % count), intervalMs);
    return () => clearTimeout(id);
  }, [autoplay, index, count, intervalMs]);

  const active = count === 0 ? 0 : Math.min(index, count - 1);

  // Se a troca pelo teclado aconteceu com o foco em "Ver jogo", o foco acompanha o slide novo
  // (senão ficaria num link escondido, e Enter abriria o jogo anterior).
  useEffect(() => {
    if (!moveFocusToLink.current) return;
    moveFocusToLink.current = false;
    links.current[active]?.focus();
  }, [active]);

  if (count === 0) return null;

  function go(delta: number) {
    setIndex((i) => (i + delta + count) % count);
  }

  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (count < 2) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      moveFocusToLink.current = links.current.includes(document.activeElement as HTMLAnchorElement);
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    }
  }

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques em alta"
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onPointerDown={() => {
        pointerDown.current = true;
      }}
      onFocus={() => {
        if (pointerDown.current) {
          pointerDown.current = false;
          return;
        }
        setFocused(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      className="relative mt-6 h-[22rem] overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 shadow-2xl shadow-violet-950/40 sm:h-[26rem]"
    >
      {games.map((game, i) => {
        const isActive = i === active;
        return (
          <div
            key={game.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} de ${count}: ${game.name}`}
            aria-hidden={isActive ? undefined : true}
            className={`absolute inset-0 transition duration-700 ease-out motion-reduce:transition-none ${
              isActive ? "z-10 scale-100 opacity-100" : "pointer-events-none scale-[1.03] opacity-0"
            }`}
          >
            {game.heroUrl ? (
              // Arte grande de fundo, já no tamanho 1080p do IGDB.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={game.heroUrl}
                alt=""
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-violet-900 via-zinc-900 to-cyan-950" />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/80 to-zinc-950/10" />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent" />

            <div className="relative flex h-full items-end justify-between gap-8 p-6 pb-16 sm:p-10 sm:pb-16">
              <div className="max-w-xl">
                <span className="text-brand-gradient text-xs font-bold uppercase tracking-[0.2em]">
                  #{i + 1} em alta
                </span>
                <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-white sm:text-5xl">{game.name}</h2>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-zinc-300">
                  <RatingBadge rating={game.rating} />
                  {game.genres.slice(0, 2).map((g) => (
                    <span key={g} className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs">
                      {g}
                    </span>
                  ))}
                </div>
                <Link
                  href={`/jogo/${game.slug}`}
                  ref={(el) => {
                    links.current[i] = el;
                  }}
                  tabIndex={isActive ? undefined : -1}
                  className="bg-brand-gradient mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                >
                  Ver jogo
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
              </div>
              {game.coverUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resizeIgdbUrl(game.coverUrl, "cover_big_2x")}
                  alt=""
                  loading={i === 0 ? "eager" : "lazy"}
                  className="hidden aspect-[3/4] w-44 shrink-0 rotate-2 rounded-xl object-cover shadow-2xl ring-1 ring-white/20 md:block lg:w-52"
                />
              )}
            </div>
          </div>
        );
      })}

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-5 z-20 flex items-center gap-3 px-6 sm:px-10">
          <div className="flex items-center gap-2">
            {games.map((game, i) => (
              <button
                key={game.id}
                type="button"
                aria-label={`Ir para o destaque ${i + 1}`}
                aria-current={i === active ? "true" : undefined}
                onClick={() => setIndex(i)}
                className={`h-1.5 w-6 rounded-full transition-opacity motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                  i === active ? "bg-brand-gradient opacity-100" : "bg-white opacity-40 hover:opacity-70"
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label={userPaused ? "Continuar destaques" : "Pausar destaques"}
            onClick={() => {
              // Quem pede "Continuar" de propósito vence a pausa por foco (padrão WAI-ARIA).
              if (userPaused) setFocused(false);
              setUserPaused((p) => !p);
            }}
            className="glass ml-auto rounded-full p-2 text-white transition hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <PauseIcon paused={userPaused} />
          </button>
        </div>
      )}
    </section>
  );
}
