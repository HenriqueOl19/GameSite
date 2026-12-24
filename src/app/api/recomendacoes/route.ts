import { getRecomendados, gostoDosJogos } from "@/lib/catalog/catalog";
import { STYLES } from "@/lib/catalog/styles";
import { isRecord } from "@/lib/isRecord";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUGS = 300;
const PER_STYLE = 12;
const MAX_GAMES = 12;

const styleName = (genreId: number) => STYLES.find((s) => s.source === "genre" && s.igdbId === genreId)?.name ?? null;

/** Recomendações pelo gosto ({jogos: slugs da lista}): jogos bem avaliados dos estilos favoritos, fora da lista, com o motivo. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const slugs = isRecord(body) && Array.isArray(body.jogos) ? body.jogos : null;
  if (!slugs || !slugs.every((s): s is string => typeof s === "string" && SLUG.test(s) && s.length <= 120)) {
    return Response.json({ error: "inválido" }, { status: 400 });
  }
  const list = slugs.slice(0, MAX_SLUGS);
  try {
    const taste = await gostoDosJogos(list);
    const owned = new Set(list);
    const seen = new Set<string>();
    const groups = await Promise.all(taste.genreIds.map((id) => getRecomendados(id, list, PER_STYLE).then((games) => ({ id, games }))));
    const games = [];
    // Intercala os estilos (o 1º de cada, depois o 2º...) para a fileira não ficar toda de um estilo só.
    for (let i = 0; i < PER_STYLE && games.length < MAX_GAMES; i++) {
      for (const { id, games: list } of groups) {
        const g = list[i];
        if (!g || owned.has(g.slug) || seen.has(g.slug)) continue;
        seen.add(g.slug);
        const name = styleName(id);
        games.push({ ...g, reason: name ? `Porque você curte ${name}` : "Combina com a sua lista" });
        if (games.length >= MAX_GAMES) break;
      }
    }
    return Response.json({ games });
  } catch {
    return Response.json({ error: "indisponível" }, { status: 503 });
  }
}
