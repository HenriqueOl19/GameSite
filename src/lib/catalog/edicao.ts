import type { GameSummary } from "./types";

const DAY_MS = 86_400_000;
/** Brasília não tem horário de verão desde 2019: UTC−3 o ano todo. */
const BRT_OFFSET_MS = 3 * 3_600_000;
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export type Edition = { number: number; start: Date; end: Date; label: string };

/** A edição da home: a semana do ano (ISO, de segunda a domingo) no horário de Brasília. */
export function weeklyEdition(now: Date): Edition {
  const local = new Date(now.getTime() - BRT_OFFSET_MS);
  const day = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
  const weekday = (day.getUTCDay() + 6) % 7; // segunda = 0
  const start = new Date(day.getTime() - weekday * DAY_MS);
  const end = new Date(start.getTime() + 6 * DAY_MS);
  // Semana ISO: a que contém a quinta-feira.
  const thursday = new Date(start.getTime() + 3 * DAY_MS);
  const jan1 = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const number = Math.floor((thursday.getTime() - jan1) / DAY_MS / 7) + 1;
  return { number, start, end, label: weekLabel(start, end) };
}

function weekLabel(start: Date, end: Date): string {
  const [d1, m1, y1] = [start.getUTCDate(), start.getUTCMonth(), start.getUTCFullYear()];
  const [d2, m2, y2] = [end.getUTCDate(), end.getUTCMonth(), end.getUTCFullYear()];
  if (y1 !== y2) return `Semana de ${d1} de ${MONTHS[m1]} de ${y1} a ${d2} de ${MONTHS[m2]} de ${y2}`;
  if (m1 !== m2) return `Semana de ${d1} de ${MONTHS[m1]} a ${d2} de ${MONTHS[m2]} de ${y2}`;
  return `Semana de ${d1} a ${d2} de ${MONTHS[m2]} de ${y2}`;
}

/** Jogo da semana automático: a maior nota entre os em alta (empate: o mais bem colocado). */
export function pickGameOfWeek<T extends GameSummary>(games: T[]): T | null {
  let best: T | null = null;
  for (const g of games) {
    if (g.rating === null) continue;
    if (!best || g.rating > best.rating!) best = g;
  }
  return best ?? games[0] ?? null;
}
