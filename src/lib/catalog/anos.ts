/** Primeiro ano com página de "melhores do ano". */
export const FIRST_BEST_YEAR = 1980;
/** Quantos jogos entram no ranking do ano. */
export const BEST_OF_YEAR_SIZE = 50;

export const currentYear = (now: Date = new Date()) => now.getUTCFullYear();

/** "2025" vira 2025 se estiver entre 1980 e o ano atual; o resto (futuro, "02025", "abc"), null. */
export function parseBestYear(value: string, now: Date = new Date()): number | null {
  if (!/^[12]\d{3}$/.test(value)) return null;
  const year = Number(value);
  return year >= FIRST_BEST_YEAR && year <= currentYear(now) ? year : null;
}

/** Do ano atual até 1980, do mais recente para o mais antigo. */
export function bestYears(now: Date = new Date()): number[] {
  const last = currentYear(now);
  return Array.from({ length: last - FIRST_BEST_YEAR + 1 }, (_, i) => last - i);
}
