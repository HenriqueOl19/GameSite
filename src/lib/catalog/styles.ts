import type { Style, StyleSource } from "./types";

// IDs conferidos no IGDB em 2026-12-21 com scripts/igdb-inspect.mjs.
// O tema 42 (Erotic) fica de fora de propósito.

const GENRES: Style[] = [
  { slug: "point-and-click", name: "Point-and-click", source: "genre", igdbId: 2 },
  { slug: "luta", name: "Luta", source: "genre", igdbId: 4 },
  {
    slug: "tiro",
    name: "Tiro",
    source: "genre",
    igdbId: 5,
    description: "Jogos de tiro, em primeira ou terceira pessoa, do competitivo ao campanha solo.",
  },
  { slug: "musica", name: "Música", source: "genre", igdbId: 7 },
  { slug: "plataforma", name: "Plataforma", source: "genre", igdbId: 8 },
  { slug: "quebra-cabeca", name: "Quebra-cabeça", source: "genre", igdbId: 9 },
  {
    slug: "corrida",
    name: "Corrida",
    source: "genre",
    igdbId: 10,
    description: "Velocidade em pista, rua ou terra, do arcade à simulação.",
  },
  { slug: "estrategia-em-tempo-real", name: "Estratégia em tempo real", source: "genre", igdbId: 11 },
  {
    slug: "rpg",
    name: "RPG",
    source: "genre",
    igdbId: 12,
    description: "Aventuras com personagem que evolui, histórias longas e muitas escolhas.",
  },
  { slug: "simulador", name: "Simulador", source: "genre", igdbId: 13 },
  { slug: "esporte", name: "Esporte", source: "genre", igdbId: 14 },
  { slug: "estrategia", name: "Estratégia", source: "genre", igdbId: 15 },
  { slug: "estrategia-por-turnos", name: "Estratégia por turnos", source: "genre", igdbId: 16 },
  { slug: "tatico", name: "Tático", source: "genre", igdbId: 24 },
  { slug: "hack-and-slash", name: "Hack and slash / Beat 'em up", source: "genre", igdbId: 25 },
  { slug: "quiz", name: "Quiz / Perguntas", source: "genre", igdbId: 26 },
  { slug: "pinball", name: "Pinball", source: "genre", igdbId: 30 },
  { slug: "aventura", name: "Aventura", source: "genre", igdbId: 31 },
  { slug: "indie", name: "Indie", source: "genre", igdbId: 32 },
  { slug: "arcade", name: "Arcade", source: "genre", igdbId: 33 },
  { slug: "visual-novel", name: "Visual novel", source: "genre", igdbId: 34 },
  { slug: "cartas-e-tabuleiro", name: "Cartas e tabuleiro", source: "genre", igdbId: 35 },
  { slug: "moba", name: "MOBA", source: "genre", igdbId: 36 },
];

const THEMES: Style[] = [
  { slug: "acao", name: "Ação", source: "theme", igdbId: 1 },
  { slug: "fantasia", name: "Fantasia", source: "theme", igdbId: 17 },
  { slug: "ficcao-cientifica", name: "Ficção científica", source: "theme", igdbId: 18 },
  { slug: "terror", name: "Terror", source: "theme", igdbId: 19 },
  { slug: "suspense", name: "Suspense", source: "theme", igdbId: 20 },
  { slug: "sobrevivencia", name: "Sobrevivência", source: "theme", igdbId: 21 },
  { slug: "historico", name: "Histórico", source: "theme", igdbId: 22 },
  { slug: "furtividade", name: "Furtividade", source: "theme", igdbId: 23 },
  { slug: "comedia", name: "Comédia", source: "theme", igdbId: 27 },
  { slug: "negocios", name: "Negócios", source: "theme", igdbId: 28 },
  { slug: "drama", name: "Drama", source: "theme", igdbId: 31 },
  { slug: "nao-ficcao", name: "Não ficção", source: "theme", igdbId: 32 },
  { slug: "sandbox", name: "Sandbox", source: "theme", igdbId: 33 },
  { slug: "educativo", name: "Educativo", source: "theme", igdbId: 34 },
  { slug: "infantil", name: "Infantil", source: "theme", igdbId: 35 },
  { slug: "mundo-aberto", name: "Mundo aberto", source: "theme", igdbId: 38 },
  { slug: "guerra", name: "Guerra", source: "theme", igdbId: 39 },
  { slug: "festa", name: "Festa", source: "theme", igdbId: 40 },
  { slug: "4x", name: "4X", source: "theme", igdbId: 41 },
  { slug: "misterio", name: "Mistério", source: "theme", igdbId: 43 },
  { slug: "romance", name: "Romance", source: "theme", igdbId: 44 },
];

const KEYWORDS: Style[] = [
  {
    slug: "soulslike",
    name: "Soulslike",
    source: "keyword",
    igdbId: 17326,
    description: "Jogos difíceis, com combate punitivo e muita exploração.",
  },
  {
    slug: "roguelike",
    name: "Roguelike",
    source: "keyword",
    igdbId: 416,
    description: "Cada partida é diferente: mapas gerados na hora e morte que recomeça tudo.",
  },
  { slug: "roguelite", name: "Roguelite", source: "keyword", igdbId: 17292 },
  {
    slug: "metroidvania",
    name: "Metroidvania",
    source: "keyword",
    igdbId: 477,
    description: "Mapas interligados que se abrem conforme você ganha novas habilidades.",
  },
  { slug: "cozy", name: "Cozy (aconchegante)", source: "keyword", igdbId: 24685 },
  { slug: "survival-horror", name: "Survival horror", source: "keyword", igdbId: 1836 },
  { slug: "deckbuilding", name: "Deckbuilding", source: "keyword", igdbId: 54521 },
  { slug: "immersive-sim", name: "Immersive sim", source: "keyword", igdbId: 43194 },
  { slug: "bullet-hell", name: "Bullet hell", source: "keyword", igdbId: 911 },
  { slug: "city-builder", name: "Construção de cidades", source: "keyword", igdbId: 3533 },
  { slug: "boomer-shooter", name: "Boomer shooter", source: "keyword", igdbId: 27308 },
  { slug: "cooperativo", name: "Cooperativo", source: "keyword", igdbId: 57311 },
  { slug: "construcao-de-base", name: "Construção de base", source: "keyword", igdbId: 1905 },
  { slug: "crafting", name: "Crafting", source: "keyword", igdbId: 510 },
];

export const STYLES: Style[] = [...GENRES, ...THEMES, ...KEYWORDS];

export const HOME_STYLE_SLUGS: string[] = ["soulslike", "roguelike", "rpg", "metroidvania", "tiro", "corrida"];

const bySlug = new Map(STYLES.map((s) => [s.slug, s]));

export function getStyle(slug: string): Style | undefined {
  return bySlug.get(slug);
}

export function findStyle(source: StyleSource, id: number): Style | undefined {
  return STYLES.find((s) => s.source === source && s.igdbId === id);
}

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

const words = (s: string) => normalize(s).split(/[^a-z0-9]+/).filter(Boolean);

export function searchStyles(q: string, limit = 5): Style[] {
  const term = normalize(q);
  if (term.length < 2) return [];
  return STYLES.filter(
    (s) =>
      normalize(s.name).startsWith(term) ||
      normalize(s.slug).startsWith(term) ||
      [...words(s.name), ...words(s.slug)].some((w) => w.startsWith(term)),
  ).slice(0, limit);
}

const FIELD: Record<StyleSource, string> = { genre: "genres", theme: "themes", keyword: "keywords" };

export function styleWhereClause(style: Style): string {
  return `${FIELD[style.source]} = (${style.igdbId})`;
}
