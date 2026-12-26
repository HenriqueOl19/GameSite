"use client";

import type { GameSummary } from "@/lib/catalog/types";
import { learn, type MatchAction, type Weights } from "@/lib/match/motor";
import { removeFromList, saveToList } from "./lista";
import { createLocalStore, isRecord } from "./localStore";

export type LikedGame = Pick<GameSummary, "slug" | "name" | "coverUrl" | "genres">;
export type MatchState = {
  seen: string[];
  weights: Weights;
  liked: LikedGame[];
  swipes: number;
  resultSeen: boolean;
  /** A última carta, para o "Desfazer" (só uma). */
  last: { game: GameSummary; action: MatchAction; weights: Weights } | null;
};

const MAX_SEEN = 1000;
const MAX_LIKED = 200;
const EMPTY: MatchState = { seen: [], weights: {}, liked: [], swipes: 0, resultSeen: false, last: null };
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : null);

function parseLiked(v: unknown): LikedGame | null {
  if (!isRecord(v) || typeof v.slug !== "string" || typeof v.name !== "string") return null;
  return { slug: v.slug, name: v.name, coverUrl: typeof v.coverUrl === "string" ? v.coverUrl : null, genres: strings(v.genres) ?? [] };
}

function parseMatch(raw: unknown): MatchState | null {
  if (!isRecord(raw) || raw.v !== 1) return null;
  const seen = strings(raw.seen);
  if (!seen || !isRecord(raw.weights) || !Array.isArray(raw.liked) || typeof raw.swipes !== "number") return null;
  const weights: Weights = {};
  for (const [k, w] of Object.entries(raw.weights)) if (typeof w === "number" && Number.isFinite(w)) weights[k] = w;
  // "Desfazer" não sobrevive a recarregar a página: só vale logo depois da carta.
  return {
    seen: seen.slice(-MAX_SEEN),
    weights,
    liked: raw.liked.map(parseLiked).filter((l): l is LikedGame => l !== null).slice(-MAX_LIKED),
    swipes: Math.max(0, Math.floor(raw.swipes)),
    resultSeen: raw.resultSeen === true,
    last: null,
  };
}

export const matchStore = createLocalStore<MatchState>("gamesite:match", parseMatch, EMPTY, (s) => ({
  v: 1,
  seen: s.seen,
  weights: s.weights,
  liked: s.liked,
  swipes: s.swipes,
  resultSeen: s.resultSeen,
}));

const current = () => matchStore.get() ?? EMPTY;

/** Decide uma carta: Quero jogar e Já zerei vão para a lista; todas ensinam o gosto. */
export function swipe(game: GameSummary, action: MatchAction): void {
  const s = current();
  if (action !== "pular") saveToList(game, action);
  const liked = action === "pular" ? s.liked : [...s.liked, { slug: game.slug, name: game.name, coverUrl: game.coverUrl, genres: game.genres }].slice(-MAX_LIKED);
  matchStore.set({
    ...s,
    seen: [...s.seen, game.slug].slice(-MAX_SEEN),
    weights: learn(s.weights, game, action),
    liked,
    swipes: s.swipes + 1,
    last: { game, action, weights: s.weights },
  });
}

/** Desfaz a última carta (tira da lista se tinha entrado). Devolve o jogo para mostrar de novo. */
export function undo(): GameSummary | null {
  const s = current();
  if (!s.last) return null;
  const { game, action, weights } = s.last;
  if (action !== "pular") removeFromList(game.slug);
  matchStore.set({
    ...s,
    seen: s.seen.filter((slug) => slug !== game.slug),
    weights,
    liked: action === "pular" ? s.liked : s.liked.filter((l) => l.slug !== game.slug),
    swipes: Math.max(0, s.swipes - 1),
    last: null,
  });
  return game;
}

export function markResultSeen(): void {
  matchStore.set({ ...current(), resultSeen: true });
}

export function resetMatch(): void {
  matchStore.set({ ...EMPTY });
}
