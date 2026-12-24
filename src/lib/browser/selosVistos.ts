"use client";

/** Selos que este navegador já avisou (para o aviso "Selo desbloqueado" aparecer uma vez só). */
export const SEEN_KEY = "gamesite:selos-vistos";

function read(): string[] | null {
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    if (raw === null) return null;
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function write(ids: string[]): void {
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
  } catch {
    // Sem localStorage: sem aviso, mas também sem repetir nesta aba.
  }
}

/** Devolve os selos ganhos que ainda não foram avisados e marca todos como vistos. Na 1ª vez só guarda, sem avisar. */
export function takeNewBadges(earned: string[]): string[] {
  const seen = read();
  if (seen === null) {
    write(earned);
    return [];
  }
  const fresh = earned.filter((id) => !seen.includes(id));
  if (fresh.length > 0) write([...seen, ...fresh]);
  return fresh;
}
