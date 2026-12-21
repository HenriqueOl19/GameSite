import { EROTIC_THEME_ID, MAIN_GAME_TYPES, RECENT_WINDOW_DAYS } from "@/lib/igdb/constants";

/** Timestamp Unix (segundos) de `now` menos a janela de recência. */
export function recentCutoff(now: Date): number {
  return Math.floor(now.getTime() / 1000) - RECENT_WINDOW_DAYS * 24 * 60 * 60;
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
