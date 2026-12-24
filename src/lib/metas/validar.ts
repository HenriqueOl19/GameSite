/** Metas: um número de jogos por ano. Vale para o navegador e para a conta. */
export type Goals = Record<number, number>;

export const MAX_GOAL = 365;
export const validYear = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 2000 && (v as number) <= 2100;
export const validGoal = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= MAX_GOAL;

export function parseGoals(raw: unknown): Goals {
  const out: Goals = {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    const year = Number(k);
    if (validYear(year) && validGoal(v)) out[year] = v;
  }
  return out;
}
