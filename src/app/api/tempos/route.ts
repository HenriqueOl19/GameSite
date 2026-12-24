import { getTemposParaZerar } from "@/lib/catalog/catalog";

const MAX_IDS = 100;

/** Tempo da história principal (segundos) de até 100 jogos (?ids=1,2,3), por id. */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("ids") ?? "";
  const ids = [...new Set(raw.split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, MAX_IDS);
  if (ids.length === 0) return Response.json({ tempos: {} });
  try {
    const tempos = await getTemposParaZerar(ids);
    return Response.json({ tempos }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return Response.json({ error: "indisponível" }, { status: 503 });
  }
}
