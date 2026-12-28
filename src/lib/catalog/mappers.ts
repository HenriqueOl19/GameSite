import { EROTIC_THEME_ID, MAIN_GAME_TYPES } from "@/lib/igdb/constants";
import { mapStoreIds } from "@/lib/precos/ids";
import {
  mapDeveloperId,
  mapEngines,
  mapExtras,
  mapOfficialLinks,
  mapPerspectives,
  mapRatings,
  mapRelease,
  mapSeries,
  mapSeriesPage,
  mapStores,
  mapVideos,
} from "./detalhes";
import { mapClassInd, mapGameModes, mapPortuguese, mapFriends } from "./ficha";
import { igdbImageUrl } from "./images";
import { mapPlatforms, platformFamiliesOf } from "./platforms";
import { findStyle as findStyleInTable } from "./styles";
import type { GameDetail, GameSummary, Style, StyleSource, Tag } from "./types";

export const GAME_SUMMARY_FIELDS =
  "name,slug,cover.image_id,first_release_date,total_rating,genres.id,genres.name,themes,platforms.id,platforms.platform_family";

export const GAME_DETAIL_FIELDS = [
  GAME_SUMMARY_FIELDS,
  "summary,artworks.image_id,screenshots.image_id,videos.video_id,genres.id,themes.id,themes.name",
  "platforms.name,platforms.abbreviation,involved_companies.developer,involved_companies.company.name",
  "language_supports.language.locale,language_supports.language_support_type",
  "age_ratings.organization,age_ratings.rating_category.rating,game_modes",
  "multiplayer_modes.onlinecoop,multiplayer_modes.onlinecoopmax,multiplayer_modes.offlinecoop,multiplayer_modes.offlinecoopmax",
  "multiplayer_modes.splitscreen,multiplayer_modes.onlinemax,multiplayer_modes.campaigncoop,multiplayer_modes.dropin",
  "similar_games.name,similar_games.slug,similar_games.cover.image_id,similar_games.first_release_date",
  "similar_games.total_rating,similar_games.genres.id,similar_games.genres.name,similar_games.themes",
  "similar_games.game_type,similar_games.version_parent,similar_games.platforms.id,similar_games.platforms.platform_family",
  "release_dates.date,release_dates.date_format,release_dates.y,release_dates.m",
  "aggregated_rating,aggregated_rating_count,rating,rating_count,websites.type,websites.url",
  "external_games.uid,external_games.external_game_source,external_games.url",
  "franchises.id,franchises.slug,franchises.name,collections.id,collections.slug,collections.name,player_perspectives.id,game_engines.name,videos.name,involved_companies.company.id",
  ...["dlcs", "expansions", "standalone_expansions", "remakes", "remasters"].map(
    (k) => `${k}.name,${k}.slug,${k}.cover.image_id,${k}.first_release_date,${k}.themes,${k}.platforms.id,${k}.platforms.platform_family`,
  ),
].join(",");

// Campos crus do IGDB: qualquer um pode faltar.
type Raw = Record<string, unknown>;
type RawNamed = { id?: number; name?: string };

const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const str = (v: unknown): string | null => (typeof v === "string" && v.length > 0 ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const imageId = (v: unknown): string | null => str((v as Raw | undefined)?.image_id);

/** IDs dos temas, aceitando tanto [42] quanto [{id: 42}]. */
function themeIds(raw: Raw): number[] {
  return arr<unknown>(raw.themes)
    .map((t) => (typeof t === "number" ? t : num((t as Raw)?.id)))
    .filter((id): id is number => id !== null);
}

export function isAdult(raw: unknown): boolean {
  return themeIds((raw ?? {}) as Raw).includes(EROTIC_THEME_ID);
}

/** Filtros comuns aplicados no módulo (para listas que a consulta não filtra, como similar_games). */
export function passesCommonFilters(input: unknown): boolean {
  const raw = (input ?? {}) as Raw;
  if (isAdult(raw)) return false;
  if (raw.version_parent !== undefined && raw.version_parent !== null) return false;
  const type = num(raw.game_type);
  return type === null || MAIN_GAME_TYPES.includes(type);
}

export function mapGameSummary(input: unknown): GameSummary {
  const raw = (input ?? {}) as Raw;
  const cover = imageId(raw.cover);
  const ts = num(raw.first_release_date);
  const rating = num(raw.total_rating);
  return {
    id: num(raw.id) ?? 0,
    slug: str(raw.slug) ?? "",
    name: str(raw.name) ?? "",
    coverUrl: cover ? igdbImageUrl(cover, "cover_big") : null,
    year: ts !== null ? new Date(ts * 1000).getUTCFullYear() : null,
    rating: rating !== null ? Math.round(rating) : null,
    // Nome em pt-BR quando o gênero está na tabela de estilos; senão, o nome do IGDB.
    genres: arr<RawNamed>(raw.genres)
      .map((g) => {
        const id = num(g?.id);
        return (id !== null ? findStyleInTable("genre", id)?.name : undefined) ?? str(g?.name);
      })
      .filter((n): n is string => n !== null),
    platformFamilies: platformFamiliesOf(raw),
    releaseDate: ts !== null ? ts * 1000 : null,
  };
}

export function heroImageUrl(input: unknown): string | null {
  const raw = (input ?? {}) as Raw;
  const id = imageId(arr(raw.artworks)[0]) ?? imageId(arr(raw.screenshots)[0]) ?? imageId(raw.cover);
  return id ? igdbImageUrl(id, "1080p") : null;
}

function toTags(items: unknown, source: StyleSource, findStyle: (s: StyleSource, id: number) => Style | undefined): Tag[] {
  return arr<RawNamed>(items).flatMap((item) => {
    const id = num(item?.id);
    const style = id !== null ? findStyle(source, id) : undefined;
    const name = style?.name ?? str(item?.name);
    return name ? [{ name, styleSlug: style?.slug ?? null }] : [];
  });
}

export function mapGameDetail(
  input: unknown,
  findStyle: (source: StyleSource, id: number) => Style | undefined,
): GameDetail {
  const raw = (input ?? {}) as Raw;
  const developer = arr<Raw>(raw.involved_companies).find((c) => c?.developer === true);
  return {
    ...mapGameSummary(raw),
    summary: str(raw.summary),
    heroUrl: heroImageUrl(raw),
    developer: str((developer?.company as Raw | undefined)?.name),
    ...mapPlatforms(raw),
    portuguese: mapPortuguese(raw),
    classInd: mapClassInd(raw),
    gameModes: mapGameModes(raw),
    friends: mapFriends(raw),
    timeToBeat: null,
    release: mapRelease(raw),
    ratings: mapRatings(raw),
    stores: mapStores(raw),
    officialLinks: mapOfficialLinks(raw),
    storeIds: mapStoreIds(raw),
    perspectives: mapPerspectives(raw),
    engines: mapEngines(raw),
    videos: mapVideos(raw),
    extras: mapExtras(raw),
    series: mapSeries(raw),
    seriesPage: mapSeriesPage(raw),
    developerId: mapDeveloperId(raw),
    franchiseGames: [],
    studioGames: [],
    tags: [...toTags(raw.genres, "genre", findStyle), ...toTags(raw.themes, "theme", findStyle)],
    screenshots: arr<unknown>(raw.screenshots)
      .map(imageId)
      .filter((id): id is string => id !== null)
      .map((id) => igdbImageUrl(id, "1080p")),
    similar: arr<unknown>(raw.similar_games)
      .filter(passesCommonFilters)
      .map(mapGameSummary)
      .filter((g) => g.slug !== ""),
  };
}
