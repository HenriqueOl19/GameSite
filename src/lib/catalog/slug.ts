/**
 * Slug de jogo (e de série) do IGDB: minúsculas, números e hífens.
 * Nomes repetidos ganham "--1", "--2"… (ex.: hades--1), então aceita hífens seguidos no meio.
 */
export const GAME_SLUG = /^[a-z0-9]+(?:-+[a-z0-9]+)*$/;
export const MAX_SLUG = 120;

export const isGameSlug = (s: unknown): s is string => typeof s === "string" && s.length <= MAX_SLUG && GAME_SLUG.test(s);
