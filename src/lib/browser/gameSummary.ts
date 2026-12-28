import type { GameSummary, PlatformFamily } from "@/lib/catalog/types";
import { isRecord } from "@/lib/isRecord";

const FAMILIES: PlatformFamily[] = ["pc", "playstation", "xbox", "nintendo", "mobile"];
const numOrNull = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Lê um GameSummary guardado no navegador; dados fora do formato dão `null`. */
export function parseGameSummary(v: unknown): GameSummary | null {
  if (!isRecord(v) || typeof v.slug !== "string" || !v.slug || typeof v.id !== "number" || typeof v.name !== "string") return null;
  return {
    id: v.id,
    slug: v.slug,
    name: v.name,
    coverUrl: typeof v.coverUrl === "string" ? v.coverUrl : null,
    year: numOrNull(v.year),
    rating: numOrNull(v.rating),
    genres: Array.isArray(v.genres) ? v.genres.filter((g): g is string => typeof g === "string") : [],
    platformFamilies: Array.isArray(v.platformFamilies)
      ? v.platformFamilies.filter((p): p is PlatformFamily => FAMILIES.includes(p as PlatformFamily))
      : [],
    // Só quando veio: item antigo, sem a data, continua sem ela (e cai na regra do ano).
    ...(v.releaseDate === null || (typeof v.releaseDate === "number" && Number.isFinite(v.releaseDate)) ? { releaseDate: v.releaseDate } : {}),
  };
}

export const pickSummary = (g: GameSummary): GameSummary => ({
  id: g.id,
  slug: g.slug,
  name: g.name,
  coverUrl: g.coverUrl,
  year: g.year,
  rating: g.rating,
  genres: g.genres,
  platformFamilies: g.platformFamilies,
  ...(g.releaseDate !== undefined ? { releaseDate: g.releaseDate } : {}),
});
