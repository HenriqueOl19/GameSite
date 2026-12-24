import { getJogosPorSteamIds } from "@/lib/catalog/catalog";
import type { GameSummary } from "@/lib/catalog/types";
import { getOwnedGames, parseSteamProfile, resolveSteamId, SteamError } from "@/lib/steam/biblioteca";

type Found = { game: GameSummary; minutes: number; recent: boolean };

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** Biblioteca de um perfil Steam já achada no catálogo, para a pessoa escolher o que importar. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { perfil?: unknown } | null;
  const profile = typeof body?.perfil === "string" && body.perfil.length <= 300 ? parseSteamProfile(body.perfil) : null;
  if (!profile) return json({ error: "link" }, 400);
  try {
    const owned = await getOwnedGames(await resolveSteamId(profile));
    const found = await getJogosPorSteamIds(owned.map((o) => o.appid));
    // Vários appids podem ser o mesmo jogo (edições): fica um, com mais horas.
    const bySlug = new Map<string, Found>();
    let notFound = 0;
    for (const o of owned) {
      const game = found.get(o.appid);
      if (!game) {
        notFound++;
        continue;
      }
      const prev = bySlug.get(game.slug);
      bySlug.set(game.slug, {
        game,
        minutes: Math.max(prev?.minutes ?? 0, o.minutes),
        recent: (prev?.recent ?? false) || o.recent,
      });
    }
    const games = [...bySlug.values()].sort((a, b) => Number(b.recent) - Number(a.recent) || b.minutes - a.minutes || a.game.name.localeCompare(b.game.name));
    return json({ games, notFound, total: owned.length });
  } catch (error) {
    if (error instanceof SteamError && error.code === "private") return json({ error: "privado" }, 403);
    if (error instanceof SteamError && error.code === "notFound") return json({ error: "perfil" }, 404);
    console.warn("[steam] biblioteca indisponível:", error instanceof Error ? error.message : error);
    return json({ error: "indisponivel" }, 503);
  }
}
