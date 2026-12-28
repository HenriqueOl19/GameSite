import type { ListStatus } from "@/lib/browser/lista";

type Dated = { year: number | null; releaseDate?: number | null };

const ALL: ListStatus[] = ["quero", "jogando", "pausado", "desejo", "zerei"];
const BEFORE_RELEASE: ListStatus[] = ["quero", "desejo"];

/**
 * O jogo ainda não saiu? Com data: a data é futura. Sem data no IGDB ("a definir"): não saiu.
 * Item antigo, salvo quando só o ano era guardado: decide pelo ano.
 */
export function isUnreleased(g: Dated, now: number = Date.now()): boolean {
  if (g.releaseDate === null) return true;
  if (typeof g.releaseDate === "number") return g.releaseDate > now;
  return g.year !== null && g.year > new Date(now).getUTCFullYear();
}

/** Situações possíveis na lista: antes do lançamento, só Quero jogar (na vitrine ou na estante). */
export function allowedStatuses(g: Dated, now: number = Date.now()): ListStatus[] {
  return isUnreleased(g, now) ? BEFORE_RELEASE : ALL;
}
