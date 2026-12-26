"use client";

import type { DayRecord, Guess } from "@/lib/desafio/estatisticas";
import { MAX_TRIES } from "@/lib/desafio/dia";
import { createLocalStore, isRecord } from "./localStore";

export type Answer = { slug: string; name: string; coverUrl: string | null; year: number | null };
export type SavedDay = DayRecord & { answer?: Answer; reported?: boolean };
export type DesafioState = { days: Record<string, SavedDay> };

/** Quantos dias de histórico guardar (para as estatísticas). */
const KEEP_DAYS = 400;

function parseAnswer(v: unknown): Answer | undefined {
  if (!isRecord(v) || typeof v.slug !== "string" || typeof v.name !== "string") return undefined;
  return { slug: v.slug, name: v.name, coverUrl: typeof v.coverUrl === "string" ? v.coverUrl : null, year: typeof v.year === "number" ? v.year : null };
}

function parseDay(v: unknown): SavedDay | null {
  if (!isRecord(v) || !Array.isArray(v.guesses)) return null;
  const guesses: Guess[] = v.guesses
    .filter((g): g is { slug: string; name: string } => isRecord(g) && typeof g.slug === "string" && typeof g.name === "string")
    .slice(0, MAX_TRIES)
    .map((g) => ({ slug: g.slug, name: g.name }));
  const answer = parseAnswer(v.answer);
  return { guesses, solved: v.solved === true, done: v.done === true, ...(answer ? { answer } : {}), ...(v.reported === true ? { reported: true } : {}) };
}

function parseDesafio(raw: unknown): DesafioState | null {
  if (!isRecord(raw) || raw.v !== 1 || !isRecord(raw.days)) return null;
  const days: Record<string, SavedDay> = {};
  for (const [day, v] of Object.entries(raw.days).sort(([a], [b]) => b.localeCompare(a)).slice(0, KEEP_DAYS)) {
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(day) ? parseDay(v) : null;
    if (parsed) days[day] = parsed;
  }
  return { days };
}

export const desafioStore = createLocalStore<DesafioState>("gamesite:desafio", parseDesafio, { days: {} }, (s) => ({ v: 1, ...s }));

const current = () => desafioStore.get() ?? { days: {} };
const EMPTY_DAY: SavedDay = { guesses: [], solved: false, done: false };

function update(day: string, fn: (d: SavedDay) => SavedDay): void {
  const s = current();
  desafioStore.set({ days: { ...s.days, [day]: fn(s.days[day] ?? EMPTY_DAY) } });
}

/** Guarda um palpite (ou "pulou"). Com a resposta, a partida acaba. */
export function addGuess(day: string, guess: Guess, solved: boolean, answer?: Answer): void {
  update(day, (d) => {
    if (d.done) return d;
    const guesses = [...d.guesses, guess].slice(0, MAX_TRIES);
    const done = solved || guesses.length >= MAX_TRIES;
    return { ...d, guesses, solved, done, ...(answer ? { answer } : {}) };
  });
}

/** A resposta que chegou depois da última tentativa errada. */
export function setAnswer(day: string, answer: Answer): void {
  update(day, (d) => ({ ...d, answer, done: true }));
}

export function markReported(day: string): void {
  update(day, (d) => ({ ...d, reported: true }));
}
