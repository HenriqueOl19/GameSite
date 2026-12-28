import { gostoDosJogos, sortearJogo, type Taste } from "@/lib/catalog/catalog";
import { filtersToParams, parseFilters } from "@/lib/catalog/filtros";
import { CONSOLES_COOKIE, parseConsolesCookie } from "@/lib/plataformas/consoles";
import { GAME_SLUG } from "@/lib/catalog/slug";

const SLUG = GAME_SLUG;
/** Quantos jogos salvos/vistos entram no gosto. */
const MAX_TASTE = 24;

/** Sorteia um jogo com os filtros da busca e abre a página dele. Nunca é guardado em cache. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const now = new Date();
  const consoles = (request.headers.get("cookie") ?? "")
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${CONSOLES_COOKIE}=`))
    ?.slice(CONSOLES_COOKIE.length + 1);
  // Como nas listas do site: sem plataforma escolhida, sorteia nos consoles da pessoa.
  const filters = { ...parseFilters(Object.fromEntries(url.searchParams), now), mine: parseConsolesCookie(consoles) };
  const gosto = [...new Set((url.searchParams.get("gosto") ?? "").split(",").filter((s) => SLUG.test(s) && s.length <= 120))].slice(0, MAX_TASTE);
  let slug: string | null = null;
  try {
    let taste: Taste | undefined;
    if (gosto.length > 0) {
      const t = await gostoDosJogos(gosto);
      if (t.genreIds.length > 0) taste = t;
    }
    slug = await sortearJogo(filters, now, Math.random, taste);
  } catch {
    slug = null;
  }
  const qs = filtersToParams(filters);
  const target = slug ? `/jogo/${slug}` : `/busca?${qs ? `${qs}&` : ""}surpresa=vazio`;
  return new Response(null, { status: 307, headers: { Location: new URL(target, url).href, "Cache-Control": "no-store" } });
}
