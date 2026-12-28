import { getParecidos } from "@/lib/catalog/catalog";
import { isRecord } from "@/lib/isRecord";
import { rankSimilar, similarReason } from "@/lib/match/parecidos";
import { parsePlatforms } from "@/lib/plataformas/validar";
import { GAME_SLUG } from "@/lib/catalog/slug";

const SLUG = GAME_SLUG;
const MAX_SOURCES = 20;
const MAX_EXCLUDE = 1500;
const slugList = (v: unknown, max: number): string[] | null =>
  Array.isArray(v) && v.every((s): s is string => typeof s === "string" && s.length <= 120 && SLUG.test(s)) ? v.slice(-max) : null;

/**
 * Jogos parecidos com os curtidos no Match: { jogos, excluir, plataformas }.
 * Devolve { suggestions: [{ game, reason }] }, quem combina com mais jogos primeiro.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const sources = isRecord(body) ? slugList(body.jogos, MAX_SOURCES) : null;
  const exclude = isRecord(body) ? (body.excluir === undefined ? [] : slugList(body.excluir, MAX_EXCLUDE)) : null;
  if (!isRecord(body) || !sources || sources.length === 0 || !exclude) return Response.json({ error: "inválido" }, { status: 400 });
  try {
    const found = await getParecidos(sources);
    const ranked = rankSimilar(found, { exclude: new Set([...exclude, ...sources]), platforms: parsePlatforms(body.plataformas), limit: 24 });
    return Response.json({ suggestions: ranked.map((s) => ({ game: s.game, reason: similarReason(s.because) })) });
  } catch {
    return Response.json({ error: "indisponível" }, { status: 503 });
  }
}
