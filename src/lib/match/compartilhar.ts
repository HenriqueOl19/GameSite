import { ARCHETYPES, type PlayerProfile } from "./motor";

const MAX_GENRE = 40;
type Params = URLSearchParams | Record<string, string | string[] | undefined>;

/** "a=rpg&g=RPG:60|Aventura:20": o arquétipo e os gêneros, nada que identifique a pessoa. */
export function shareQuery(p: PlayerProfile): string {
  const q = new URLSearchParams({ a: p.archetype.key });
  if (p.top.length > 0) q.set("g", p.top.map((t) => `${t.genre}:${t.percent}`).join("|"));
  return q.toString();
}

const read = (params: Params, key: string): string | null => {
  if (params instanceof URLSearchParams) return params.get(key);
  const v = params[key];
  return typeof v === "string" ? v : null;
};

/** Lê o perfil de um link compartilhado; null se o arquétipo não existir. */
export function parseShared(params: Params): PlayerProfile | null {
  const archetype = ARCHETYPES[read(params, "a") ?? ""];
  if (!archetype) return null;
  const top: PlayerProfile["top"] = [];
  for (const part of (read(params, "g") ?? "").split("|")) {
    const i = part.lastIndexOf(":");
    if (i <= 0) continue;
    const genre = part.slice(0, i).trim();
    const percent = Number(part.slice(i + 1));
    if (!genre || genre.length > MAX_GENRE || !Number.isInteger(percent) || percent < 0 || percent > 100) continue;
    top.push({ genre, percent });
    if (top.length === 3) break;
  }
  return { archetype, top };
}
