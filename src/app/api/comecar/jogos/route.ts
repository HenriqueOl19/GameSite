import { explorarJogos } from "@/lib/catalog/catalog";
import { parseFilters } from "@/lib/catalog/filtros";
import { parseConsolesCookie } from "@/lib/plataformas/consoles";

/** Jogos muito jogados nos consoles pedidos (?plataformas=nintendo.pc), para marcar "jogos que já amei". */
export async function GET(request: Request) {
  const mine = parseConsolesCookie(new URL(request.url).searchParams.get("plataformas") ?? undefined);
  try {
    const { games } = await explorarJogos({ ...parseFilters({}), mine, sort: "populares", page: 1 });
    return Response.json(
      { games: games.map(({ id, slug, name, coverUrl }) => ({ id, slug, name, coverUrl })) },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch {
    return Response.json({ error: "indisponível" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
