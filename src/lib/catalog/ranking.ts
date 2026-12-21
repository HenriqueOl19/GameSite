import { EROTIC_THEME_ID, MAIN_GAME_TYPES, RECENT_WINDOW_DAYS } from "@/lib/igdb/constants";

const DAY = 24 * 60 * 60;

// As datas são arredondadas ao dia (UTC) para a consulta ficar igual o dia inteiro;
// se mudasse a cada segundo, nunca bateria no cache.
const startOfDay = (now: Date) => Math.floor(now.getTime() / 1000 / DAY) * DAY;

/** Início (UTC) do dia de hoje menos a janela de recência, em segundos. */
export function recentCutoff(now: Date): number {
  return startOfDay(now) - RECENT_WINDOW_DAYS * DAY;
}

/** Fim do dia de hoje (UTC), em segundos: limite para "já lançado". */
export function releasedBy(now: Date): number {
  return startOfDay(now) + DAY;
}

/** Ordena pelo valor de popularidade (decrescente); jogos sem valor ficam de fora. */
export function rankByPopularity<T extends { id: number }>(
  games: T[],
  popularity: Map<number, number>,
  limit: number,
): T[] {
  return games
    .filter((g) => popularity.has(g.id))
    .sort((a, b) => popularity.get(b.id)! - popularity.get(a.id)!)
    .slice(0, limit);
}

/** Filtros comuns a toda consulta de listagem de jogos. */
export function baseFilters(): string {
  return `themes != (${EROTIC_THEME_ID}) & game_type = (${MAIN_GAME_TYPES.join(",")}) & version_parent = null`;
}
