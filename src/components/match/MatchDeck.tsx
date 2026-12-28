"use client";

import { isUnreleased } from "@/lib/catalog/lancamento";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { GameSummary } from "@/lib/catalog/types";
import { useList } from "@/lib/browser/lista";
import { markResultSeen, matchStore, resetMatch, swipe, undo } from "@/lib/browser/match";
import { nextCard, RESULT_AT, type MatchAction } from "@/lib/match/motor";
import { useGosto } from "@/lib/browser/gosto";
import { useMyPlatforms } from "@/lib/browser/plataformas";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";
import { avoids, mergeWeights, tasteWeights } from "@/lib/perfil/sugestoes";
import { MatchSuggestions } from "./MatchSuggestions";

/** Com quantos curtidos o botão "Ver jogos parecidos" aparece. */
const MIN_LIKED = 3;

/** Arrastar mais que isso decide a carta. */
const THRESHOLD = 110;
const FLY_MS = 220;

/** Gerador de números com semente: a mesma carta enquanto nada muda (render puro). */
function seeded(seed: number): () => number {
  let a = Math.floor(seed * 2 ** 31) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

const STAMP: Record<MatchAction, { text: string; className: string }> = {
  quero: { text: "Quero jogar", className: "left-5 top-6 -rotate-12 border-emerald-400 text-emerald-300" },
  pular: { text: "Pular", className: "right-5 top-6 rotate-12 border-rose-400 text-rose-300" },
  zerei: { text: "Já zerei", className: "bottom-28 left-1/2 -translate-x-1/2 border-cyan-300 text-cyan-200" },
};

function directionOf(dx: number, dy: number): MatchAction | null {
  if (dy < -THRESHOLD && Math.abs(dy) > Math.abs(dx)) return "zerei";
  if (dx > THRESHOLD) return "quero";
  if (dx < -THRESHOLD) return "pular";
  return null;
}

function Card({ game, drag, leaving, onPointerDown, onPointerMove, onPointerUp }: {
  game: GameSummary;
  drag: { dx: number; dy: number };
  leaving: MatchAction | null;
  onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => void;
}) {
  const fly = leaving === "quero" ? { x: 700, y: 40 } : leaving === "pular" ? { x: -700, y: 40 } : leaving === "zerei" ? { x: 0, y: -800 } : null;
  const x = fly?.x ?? drag.dx;
  const y = fly?.y ?? drag.dy;
  const hint = leaving ?? directionOf(drag.dx * 2.2, drag.dy * 2.2);
  const strength = leaving ? 1 : Math.min(1, Math.max(Math.abs(drag.dx), Math.abs(drag.dy)) / THRESHOLD);
  const moving = drag.dx !== 0 || drag.dy !== 0;
  return (
    <div
      role="group"
      aria-label={`Carta: ${game.name}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{ transform: `translate(${x}px, ${y}px) rotate(${x / 18}deg)`, transition: moving && !leaving ? "none" : `transform ${FLY_MS}ms ease-out` }}
      className="absolute inset-0 cursor-grab touch-none select-none overflow-hidden rounded-sm border border-white/10 bg-zinc-900 shadow-2xl shadow-black/60 active:cursor-grabbing"
    >
      {game.coverUrl ? (
        <Image src={game.coverUrl} alt="" fill sizes="(min-width: 640px) 360px, 85vw" preload draggable={false} className="pointer-events-none object-cover" />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(400px_300px_at_30%_20%,rgba(255,179,71,.25),transparent)]" />
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/85 to-transparent px-5 pb-5 pt-24">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-menu text-2xl font-semibold leading-tight text-white">{game.name}</h2>
          {game.rating !== null && <span className="shrink-0 rounded-lg bg-emerald-500 px-2 py-0.5 text-sm font-bold text-zinc-950">{game.rating}</span>}
        </div>
        <p className="mt-1 text-sm text-zinc-300">{[game.year, ...game.genres.slice(0, 3)].filter(Boolean).join(" · ")}</p>
      </div>
      {hint && (
        <span
          aria-hidden="true"
          style={{ opacity: strength }}
          className={`absolute rounded-xl border-4 bg-black/40 px-3 py-1 font-display text-2xl font-extrabold ${STAMP[hint].className}`}
        >
          {STAMP[hint].text}
        </span>
      )}
    </div>
  );
}

function RoundButton({ label, icon, onClick, tone, big = false, disabled = false }: {
  label: string; icon: string; onClick: () => void; tone: string; big?: boolean; disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex flex-col items-center gap-1.5 text-xs font-semibold text-zinc-300 disabled:opacity-40"
    >
      <span
        aria-hidden="true"
        className={`grid place-items-center rounded-full border-2 bg-zinc-950 transition group-hover:scale-105 group-active:scale-95 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-cyan-300 ${tone} ${big ? "h-16 w-16 text-3xl" : "h-12 w-12 text-xl"}`}
      >
        {icon}
      </span>
      {label}
    </button>
  );
}

/** Match de jogos: arraste (ou use os botões e as setas) e ganhe uma lista de jogos parecidos. */
export function MatchDeck({ deck }: { deck: GameSummary[] }) {
  const state = matchStore.useValue();
  const list = useList();
  const mine = useMyPlatforms();
  const gosto = useGosto() ?? EMPTY_GOSTO;
  const [seed] = useState(() => Math.random());
  const [pinned, setPinned] = useState<GameSummary | null>(null);
  const [leaving, setLeaving] = useState<MatchAction | null>(null);
  const [drag, setDrag] = useState({ dx: 0, dy: 0 });
  const [showResult, setShowResult] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);

  const current = useMemo(() => {
    if (!state || !list) return null;
    // Os jogos que a pessoa já disse que amou não precisam virar carta.
    const seen = new Set([...state.seen, ...Object.keys(list), ...gosto.amados.map((a) => a.slug), ...gosto.naoCurti]);
    if (pinned && !seen.has(pinned.slug)) return pinned;
    // Com consoles marcados, só jogos que saem neles.
    // Com consoles marcados, só jogos que saem neles; estilos dispensados no perfil ficam de fora.
    const playable = deck.filter((g) => (!mine?.length || g.platformFamilies.some((f) => mine.includes(f))) && !avoids(gosto, g));
    return nextCard(playable, seen, mergeWeights(tasteWeights(gosto), state.weights), seeded(seed + state.swipes / 1000));
  }, [deck, state, list, pinned, seed, mine, gosto]);

  const decide = (action: MatchAction) => {
    if (!current || leaving || !state) return;
    // Jogo que ainda não saiu não dá para ter zerado.
    if (action === "zerei" && isUnreleased(current)) return;
    const commit = () => {
      const likedAfter = state.liked.length + (action === "pular" ? 0 : 1);
      const reachesResult = state.swipes + 1 >= RESULT_AT && !state.resultSeen && likedAfter > 0;
      swipe(current, action);
      setPinned(null);
      setLeaving(null);
      setDrag({ dx: 0, dy: 0 });
      if (reachesResult) {
        markResultSeen();
        setShowResult(true);
      }
    };
    if (prefersReducedMotion()) return commit();
    setLeaving(action);
    setTimeout(commit, FLY_MS);
  };

  const back = () => {
    const game = undo();
    if (game) setPinned(game);
  };

  const decideRef = useRef(decide);
  useEffect(() => {
    decideRef.current = decide;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showResult || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const action: MatchAction | null = e.key === "ArrowLeft" ? "pular" : e.key === "ArrowRight" ? "quero" : e.key === "ArrowUp" ? "zerei" : null;
      if (!action) return;
      e.preventDefault();
      decideRef.current(action);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showResult]);

  if (!state || !list) return <div role="status" aria-label="Embaralhando" className="mx-auto mt-8 aspect-[3/4] w-full max-w-sm animate-pulse rounded-sm bg-zinc-800/60 motion-reduce:animate-none" />;

  if (showResult) return <MatchSuggestions state={state} onBack={() => setShowResult(false)} />;

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (leaving) return;
    start.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    setDrag({ dx: e.clientX - start.current.x, dy: Math.min(0, e.clientY - start.current.y) });
  };
  const onPointerUp = () => {
    if (!start.current) return;
    start.current = null;
    const action = directionOf(drag.dx, drag.dy);
    // Para cima num jogo que ainda não saiu: a carta volta ao lugar.
    if (action && !(action === "zerei" && current && isUnreleased(current))) decide(action);
    else setDrag({ dx: 0, dy: 0 });
  };

  const progress = Math.min(state.swipes, RESULT_AT);
  return (
    <div className="mx-auto mt-6 flex max-w-[19rem] flex-col items-center sm:max-w-sm">
      <div className="mb-4 flex w-full items-center justify-between gap-3 text-xs sm:text-sm">
        {state.liked.length + gosto.amados.length >= MIN_LIKED || (state.swipes >= RESULT_AT && state.liked.length > 0) ? (
          <button type="button" onClick={() => setShowResult(true)} className="font-semibold text-cyan-200 underline hover:text-white">
            Ver jogos parecidos
          </button>
        ) : (
          <p className="text-zinc-400">
            {progress} de {RESULT_AT} para ver jogos parecidos
          </p>
        )}
        <span aria-hidden="true" className="h-1.5 w-14 shrink-0 overflow-hidden rounded-full bg-white/10 sm:w-24">
          <span className="bg-brand-gradient block h-full transition-all" style={{ width: `${(progress / RESULT_AT) * 100}%` }} />
        </span>
      </div>

      {current ? (
        <>
          <div className="relative aspect-[3/4] w-full">
            <div aria-hidden="true" className="absolute inset-x-6 -bottom-3 top-3 rounded-sm border border-white/5 bg-zinc-900/70" />
            <div aria-hidden="true" className="absolute inset-x-3 -bottom-1.5 top-1.5 rounded-sm border border-white/5 bg-zinc-900" />
            <Card key={current.slug} game={current} drag={drag} leaving={leaving} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} />
          </div>
          <div className="mt-6 flex items-end justify-center gap-5">
            <RoundButton label="Desfazer" icon="↶" onClick={back} tone="border-white/20 text-zinc-300" disabled={!state.last || Boolean(leaving)} />
            <RoundButton label="Pular" icon="✕" onClick={() => decide("pular")} tone="border-rose-400/70 text-rose-300" big />
            <RoundButton label="Já zerei" icon="✓" onClick={() => decide("zerei")} tone="border-cyan-300/70 text-cyan-200" disabled={isUnreleased(current) || Boolean(leaving)} />
            <RoundButton label="Quero jogar" icon="♥" onClick={() => decide("quero")} tone="border-emerald-400/70 text-emerald-300" big />
          </div>
          <p className="mt-4 hidden text-center text-xs text-zinc-500 sm:block">Arraste a carta ou use as setas: ← pular, ↑ já zerei, → quero jogar</p>
        </>
      ) : (
        <div className="w-full panel p-6 text-center">
          <p className="text-zinc-300">Você viu todos os jogos do baralho por hoje.</p>
          <button type="button" onClick={() => resetMatch()} className="mt-4 pixel-corners border border-white/20 px-5 py-2 text-sm font-semibold text-white hover:bg-white/10">
            Recomeçar
          </button>
        </div>
      )}
    </div>
  );
}
