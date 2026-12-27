import type { Db } from "@/lib/conta/dados";
import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { getStyle } from "@/lib/catalog/styles";
import type { GameSummary } from "@/lib/catalog/types";
import { parseGosto } from "@/lib/perfil/gosto";
import { avoids, likedGenreIds } from "@/lib/perfil/sugestoes";
import { parsePlatforms } from "@/lib/plataformas/validar";
import { notify } from "./dados";

/** Lançamentos entre `from` e `to` (segundos) dos gêneros pedidos, os mais esperados primeiro. */
export type WeekReleases = (genreIds: number[], from: number, to: number) => Promise<GameSummary[]>;

const DAY_MS = 86_400_000;
const startOfDay = (day: string) => Date.parse(`${day}T00:00:00-03:00`);

/** Segunda-feira da semana do dia (AAAA-MM-DD, em Brasília). */
function weekStart(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  const back = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - back * DAY_MS).toISOString().slice(0, 10);
}

type Row = { user_id: string; platforms: string[] | null; taste: unknown };

/**
 * Aviso semanal pelo gosto: para quem tem estilos curtidos no perfil, o lançamento da semana mais esperado
 * de um desses estilos, nos consoles da pessoa (sem jogos da lista, "não curti" ou de estilos dispensados).
 * No máximo um por pessoa por semana (a chave é a segunda-feira).
 */
export async function tasteAlerts(db: Db, releases: WeekReleases, today: string): Promise<number> {
  const { rows } = await db.query<Row>(`select user_id, platforms, taste from profile_settings where taste is not null`);
  const people = rows
    .map((r) => ({ user: r.user_id, platforms: parsePlatforms(r.platforms ?? []), gosto: parseGosto(r.taste) }))
    .filter((p): p is typeof p & { gosto: NonNullable<typeof p.gosto> } => p.gosto !== null && likedGenreIds(p.gosto.gosta).length > 0);
  if (people.length === 0) return 0;

  const monday = weekStart(today);
  const genres = [...new Set(people.flatMap((p) => likedGenreIds(p.gosto.gosta)))];
  const games = await releases(genres, startOfDay(monday) / 1000, (startOfDay(today) + DAY_MS) / 1000 - 1);
  if (games.length === 0) return 0;

  let sent = 0;
  for (const p of people) {
    const likedNames = p.gosto.gosta.map((s) => getStyle(s)).filter((s) => s?.source === "genre").map((s) => s!.name);
    const owned = new Set(
      (await db.query<{ slug: string }>(`select slug from list_items where user_id = $1`, [p.user])).rows.map((r) => r.slug),
    );
    const game = games.find(
      (g) =>
        g.genres.some((n) => likedNames.includes(n)) &&
        (p.platforms.length === 0 || g.platformFamilies.some((f) => p.platforms.includes(f))) &&
        !owned.has(g.slug) &&
        !p.gosto.naoCurti.includes(g.slug) &&
        !avoids(p.gosto, g),
    );
    if (!game) continue;
    const style = game.genres.find((n) => likedNames.includes(n));
    const console = p.platforms.find((f) => game.platformFamilies.includes(f));
    sent += await notify(db, p.user, {
      kind: "gosto",
      key: `gosto:${monday}`,
      text: `Saiu ${game.name}, um jogo de ${style}${console ? ` para ${PLATFORM_LABEL[console]}` : ""}`,
      href: `/jogo/${game.slug}`,
      image: game.coverUrl,
    });
  }
  return sent;
}
