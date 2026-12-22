import { sortearJogo } from "@/lib/catalog/catalog";
import { filtersToParams, parseFilters } from "@/lib/catalog/filtros";

/** Sorteia um jogo com os filtros da busca e abre a página dele. Nunca é guardado em cache. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const now = new Date();
  const filters = parseFilters(Object.fromEntries(url.searchParams), now);
  let slug: string | null = null;
  try {
    slug = await sortearJogo(filters, now);
  } catch {
    slug = null;
  }
  const qs = filtersToParams(filters);
  const target = slug ? `/jogo/${slug}` : `/busca?${qs ? `${qs}&` : ""}surpresa=vazio`;
  return new Response(null, { status: 307, headers: { Location: new URL(target, url).href, "Cache-Control": "no-store" } });
}
