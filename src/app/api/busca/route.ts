import { buscarJogos } from "@/lib/catalog/catalog";
import { searchStyles } from "@/lib/catalog/styles";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  if (q.trim().length < 2) {
    return Response.json({ games: [], styles: [] });
  }

  const styles = searchStyles(q).map(({ slug, name }) => ({ slug, name }));
  try {
    const games = await buscarJogos(q);
    return Response.json(
      { games, styles },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
    );
  } catch {
    // Falha do IGDB: devolve só os estilos e não deixa a CDN guardar essa resposta incompleta.
    return Response.json({ games: [], styles }, { headers: { "Cache-Control": "no-store" } });
  }
}
