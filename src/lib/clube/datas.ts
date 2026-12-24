/** Datas do clube no fuso de Brasília (sem horário de verão desde 2019: UTC−3). Mês = "AAAA-MM". */
const OFFSET_MS = 3 * 3600_000;
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export const VOTING_DAY = 20;
export const WEEKS = 4;

const local = (ms: number) => new Date(ms - OFFSET_MS);
const pad = (n: number) => String(n).padStart(2, "0");
const parts = (m: string) => m.split("-").map(Number) as [number, number];

export const clubMonth = (ms: number) => {
  const d = local(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
};
export const clubDay = (ms: number) => local(ms).getUTCDate();
export const votingOpen = (ms: number) => clubDay(ms) >= VOTING_DAY;
/** Semana do mês: 1 (dias 1–7), 2, 3 e 4 (dia 22 em diante). */
export const clubWeek = (ms: number) => Math.min(WEEKS, Math.floor((clubDay(ms) - 1) / 7) + 1);
export const weekStart = (_m: string, week: number) => (week - 1) * 7 + 1;

export function nextMonth(m: string): string {
  const [y, mo] = parts(m);
  return mo === 12 ? `${y + 1}-01` : `${y}-${pad(mo + 1)}`;
}
export function prevMonth(m: string): string {
  const [y, mo] = parts(m);
  return mo === 1 ? `${y - 1}-12` : `${y}-${pad(mo - 1)}`;
}
export const monthName = (m: string) => MONTHS[parts(m)[1] - 1];

/** [início, fim) do mês em ms, da meia-noite de Brasília. */
export function monthBounds(m: string): [number, number] {
  const [y, mo] = parts(m);
  return [Date.UTC(y, mo - 1, 1) + OFFSET_MS, Date.UTC(y, mo, 1) + OFFSET_MS];
}
export const isMonth = (v: unknown): v is string => typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
