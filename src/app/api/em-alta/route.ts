import { getEmAlta } from "@/lib/catalog/catalog";
import { parsePlatform } from "@/lib/catalog/platforms";

/** Os 20 jogos em alta numa plataforma (?plataforma=playstation), para a fileira "Em alta no seu console". */
export async function GET(request: Request) {
  const platform = parsePlatform(new URL(request.url).searchParams.get("plataforma") ?? undefined);
  if (!platform) return Response.json({ error: "plataforma desconhecida" }, { status: 400 });
  try {
    const games = await getEmAlta(20, undefined, platform);
    return Response.json({ games }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
  } catch {
    return Response.json({ error: "indisponível" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
