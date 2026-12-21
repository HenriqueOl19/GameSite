/** Tipo de popularidade do IGDB usado para "em alta": 3 = Playing (Jogando). */
export const POPULARITY_TYPE_PLAYING = 3;
/** Tema "Erotic" do IGDB, excluído de todas as listas. */
export const EROTIC_THEME_ID = 42;
/** game_type aceitos: jogo principal, remake, remaster. */
export const MAIN_GAME_TYPES: number[] = [0, 8, 9];
/** Janela de "lançado recentemente" para o ranking em alta. */
export const RECENT_WINDOW_DAYS = 365;
/** Tempos de cache (segundos). */
export const REVALIDATE = { ranking: 21600, game: 86400, search: 3600 } as const;
