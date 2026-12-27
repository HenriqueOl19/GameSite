import { ALL_PLATFORMS_PARAM, platformsWhere } from "@/lib/plataformas/consoles";
import { parsePlatform, platformSlug, platformWhere } from "./platforms";
import { getStyle, styleWhereClause } from "./styles";
import type { ClassInd, PlatformFamily, Style } from "./types";

export type SearchSort = "populares" | "nota" | "recentes";
/** Jogos curtos: tempo da história principal até X horas. */
export type MaxHours = 5 | 10 | 20;
export const MAX_HOURS: MaxHours[] = [5, 10, 20];
export type MinRating = 60 | 70 | 80 | 90;
/** Jogar com amigos: cooperativo, no mesmo sofá (local ou tela dividida) ou online. */
export type FriendsMode = "coop" | "sofa" | "online";
export const FRIENDS_LABEL: Record<FriendsMode, string> = { coop: "Cooperativo", sofa: "No mesmo sofá", online: "Online" };
const FRIENDS_WHERE: Record<FriendsMode, string> = {
  coop: "game_modes = (3)",
  sofa: "(multiplayer_modes.offlinecoop = true | multiplayer_modes.splitscreen = true)",
  online: "(multiplayer_modes.onlinecoop = true | multiplayer_modes.onlinemax > 1)",
};

export type SearchFilters = {
  q: string;
  platform: PlatformFamily | null;
  /** ?plataforma=todas: ver todas as plataformas mesmo com consoles escolhidos. */
  allPlatforms: boolean;
  /** Os consoles da pessoa (do cookie, posto pela página; nunca da URL). Valem quando não há plataforma escolhida. */
  mine: PlatformFamily[];
  style: Style | null;
  from: number | null;
  to: number | null;
  minRating: MinRating | null;
  portuguese: boolean;
  friends: FriendsMode | null;
  /** Só jogos do catálogo do Game Pass (a lista vem da Microsoft; ver catalog.ts). */
  gamePass: boolean;
  maxAge: ClassInd | null;
  /** Só jogos curtos (pela lista de tempos do IGDB; ver catalog.ts). */
  maxHours: MaxHours | null;
  sort: SearchSort;
  page: number;
};

type Params = Record<string, string | string[] | undefined>;

export const MIN_RATINGS: MinRating[] = [60, 70, 80, 90];
export const CLASS_IND_ORDER: ClassInd[] = ["L", "10", "12", "14", "16", "18"];
export const SEARCH_SORTS: SearchSort[] = ["populares", "nota", "recentes"];
/** Limite da paginação (evita deslocamentos enormes no IGDB). */
export const MAX_PAGE = 100;
export const MIN_YEAR = 1980;
export const maxYear = (now: Date) => now.getUTCFullYear() + 2;

// Ids de age_rating_categories do ClassInd no IGDB (conferidos em 2026-12-22).
const CLASS_IND_CATEGORY: Record<ClassInd, number> = { L: 28, "10": 29, "12": 30, "14": 31, "16": 32, "18": 33 };
const PORTUGUESE_BR_LANGUAGE = 21;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";

function year(v: string, now: Date): number | null {
  if (!/^\d{4}$/.test(v)) return null;
  const n = Number(v);
  return n >= MIN_YEAR && n <= maxYear(now) ? n : null;
}

/** Lê os filtros da URL. Valores inválidos viram o padrão, sem erro. */
export function parseFilters(params: Params, now: Date = new Date()): SearchFilters {
  let from = year(first(params.de), now);
  let to = year(first(params.ate), now);
  if (from !== null && to !== null && from > to) [from, to] = [to, from];
  const nota = Number(first(params.nota));
  const classificacao = first(params.classificacao);
  const ordem = first(params.ordem);
  const duracao = Number(first(params.duracao));
  const pagina = Number(first(params.pagina));
  return {
    // Aspas e barras quebrariam o `search "…"` do IGDB; um texto só com elas conta como vazio.
    q: first(params.q).replace(/["\\]/g, "").trim(),
    platform: parsePlatform(params.plataforma),
    allPlatforms: first(params.plataforma) === ALL_PLATFORMS_PARAM,
    mine: [],
    style: getStyle(first(params.estilo)) ?? null,
    from,
    to,
    minRating: (MIN_RATINGS as number[]).includes(nota) ? (nota as MinRating) : null,
    portuguese: first(params.pt) === "1",
    friends: Object.hasOwn(FRIENDS_LABEL, first(params.amigos)) ? (first(params.amigos) as FriendsMode) : null,
    gamePass: first(params.gp) === "1",
    maxAge: (CLASS_IND_ORDER as string[]).includes(classificacao) ? (classificacao as ClassInd) : null,
    maxHours: (MAX_HOURS as number[]).includes(duracao) ? (duracao as MaxHours) : null,
    sort: (SEARCH_SORTS as string[]).includes(ordem) ? (ordem as SearchSort) : "populares",
    page: Number.isInteger(pagina) && pagina >= 1 ? Math.min(pagina, MAX_PAGE) : 1,
  };
}

/** Os consoles da pessoa estão filtrando: nenhuma plataforma escolhida e sem pedir "todas". */
export function usesMyConsoles(f: SearchFilters): boolean {
  return !f.platform && !f.allPlatforms && f.mine.length > 0;
}

/** Query string (sem "?") dos filtros, sem os valores padrão. A página só entra quando é maior que 1. */
export function filtersToParams(f: SearchFilters, overrides: Partial<SearchFilters> = {}): string {
  const v: SearchFilters = { ...f, page: 1, ...overrides };
  const p = new URLSearchParams();
  if (v.q) p.set("q", v.q);
  if (v.platform) p.set("plataforma", platformSlug(v.platform));
  else if (v.allPlatforms) p.set("plataforma", ALL_PLATFORMS_PARAM);
  if (v.style) p.set("estilo", v.style.slug);
  if (v.from !== null) p.set("de", String(v.from));
  if (v.to !== null) p.set("ate", String(v.to));
  if (v.minRating !== null) p.set("nota", String(v.minRating));
  if (v.portuguese) p.set("pt", "1");
  if (v.friends) p.set("amigos", v.friends);
  if (v.gamePass) p.set("gp", "1");
  if (v.maxAge) p.set("classificacao", v.maxAge);
  if (v.maxHours) p.set("duracao", String(v.maxHours));
  if (v.sort !== "populares") p.set("ordem", v.sort);
  if (v.page > 1) p.set("pagina", String(v.page));
  return p.toString();
}

/** Condições do IGDB para os filtros (sem os filtros comuns). */
export function filtersWhere(f: SearchFilters, now: Date = new Date()): string {
  void now;
  const parts: string[] = [];
  if (f.platform) parts.push(platformWhere(f.platform));
  else if (usesMyConsoles(f)) parts.push(platformsWhere(f.mine));
  if (f.style) parts.push(styleWhereClause(f.style));
  if (f.from !== null) parts.push(`first_release_date >= ${Date.UTC(f.from, 0, 1) / 1000}`);
  if (f.to !== null) parts.push(`first_release_date < ${Date.UTC(f.to + 1, 0, 1) / 1000}`);
  if (f.minRating !== null) parts.push(`total_rating >= ${f.minRating}`);
  if (f.portuguese) parts.push(`language_supports.language = ${PORTUGUESE_BR_LANGUAGE}`);
  if (f.friends) parts.push(FRIENDS_WHERE[f.friends]);
  if (f.maxAge) {
    const ids = CLASS_IND_ORDER.slice(0, CLASS_IND_ORDER.indexOf(f.maxAge) + 1).map((c) => CLASS_IND_CATEGORY[c]);
    parts.push(`age_ratings.rating_category = (${ids.join(",")})`);
  }
  return parts.join(" & ");
}
