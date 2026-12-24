import "server-only";

/** Biblioteca de jogos de um perfil Steam (Steam Web API, chave STEAM_API_KEY só no servidor). */

export type SteamProfile = { steamid: string } | { vanity: string };
export type OwnedGame = { appid: number; minutes: number; recent: boolean };
export type SteamErrorCode = "notFound" | "private" | "unavailable";

export class SteamError extends Error {
  constructor(public code: SteamErrorCode) {
    super(`steam: ${code}`);
  }
}

const API = "https://api.steampowered.com";
const TIMEOUT_MS = 10_000;
const STEAMID = /^7656119\d{10}$/;
const VANITY = /^[A-Za-z0-9_-]{2,64}$/;

/** Link do perfil (com nome ou número), só o número (17 dígitos) ou só o nome. */
export function parseSteamProfile(input: string): SteamProfile | null {
  const s = input.trim();
  if (!s) return null;
  if (STEAMID.test(s)) return { steamid: s };
  const url = s.match(/^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/(id|profiles)\/([^/?#]+)/i);
  if (url) {
    const value = decodeURIComponent(url[2]);
    if (url[1].toLowerCase() === "profiles") return STEAMID.test(value) ? { steamid: value } : null;
    return VANITY.test(value) ? { vanity: value } : null;
  }
  if (s.includes("/") || s.includes(".")) return null;
  return VANITY.test(s) ? { vanity: s } : null;
}

function key(): string {
  const k = process.env.STEAM_API_KEY;
  if (!k) throw new SteamError("unavailable");
  return k;
}

async function call(path: string, params: Record<string, string>): Promise<Record<string, unknown>> {
  const qs = new URLSearchParams({ key: key(), format: "json", ...params });
  let res: Response;
  try {
    res = await fetch(`${API}/${path}?${qs}`, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  } catch {
    throw new SteamError("unavailable");
  }
  // Perfil privado às vezes vem como 401/403; o resto é falha da Steam.
  if (res.status === 401 || res.status === 403) throw new SteamError("private");
  if (!res.ok) throw new SteamError("unavailable");
  const body = (await res.json().catch(() => null)) as { response?: unknown } | null;
  const response = body?.response;
  if (!response || typeof response !== "object") throw new SteamError("unavailable");
  return response as Record<string, unknown>;
}

/** Número da conta (steamid) a partir do perfil; nome sem conta → notFound. */
export async function resolveSteamId(profile: SteamProfile): Promise<string> {
  if ("steamid" in profile) return profile.steamid;
  const r = await call("ISteamUser/ResolveVanityURL/v1/", { vanityurl: profile.vanity });
  if (r.success === 1 && typeof r.steamid === "string" && STEAMID.test(r.steamid)) return r.steamid;
  throw new SteamError("notFound");
}

/** Jogos da conta, com minutos jogados. Resposta sem `games` = perfil (ou detalhes dos jogos) privado. */
export async function getOwnedGames(steamid: string): Promise<OwnedGame[]> {
  const r = await call("IPlayerService/GetOwnedGames/v1/", { steamid, include_played_free_games: "1", include_appinfo: "0" });
  if (!Array.isArray(r.games)) {
    if (r.game_count === 0) return [];
    throw new SteamError("private");
  }
  const out: OwnedGame[] = [];
  for (const g of r.games as Record<string, unknown>[]) {
    if (!Number.isInteger(g?.appid) || (g.appid as number) <= 0) continue;
    const minutes = Number.isInteger(g.playtime_forever) && (g.playtime_forever as number) > 0 ? (g.playtime_forever as number) : 0;
    const recent = Number.isInteger(g.playtime_2weeks) && (g.playtime_2weeks as number) > 0;
    out.push({ appid: g.appid as number, minutes, recent });
  }
  return out;
}
