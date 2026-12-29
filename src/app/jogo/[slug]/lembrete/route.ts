import { getJogoBase } from "@/lib/catalog/catalog";
import { icsFile, releaseDay } from "@/lib/catalog/lembrete";
import { isGameSlug } from "@/lib/catalog/slug";
import { SITE_URL } from "@/lib/site";

const notFound = () => new Response("Sem data exata de lançamento para lembrar.", { status: 404 });

/** Arquivo de calendário (.ics) com o dia do lançamento, para o calendário do celular. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isGameSlug(slug)) return notFound();
  const game = await getJogoBase(slug).catch(() => null);
  if (!game) return notFound();
  const now = new Date();
  const day = releaseDay(game.release, now);
  if (!day) return notFound();
  return new Response(icsFile(game, day, SITE_URL, now), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="lancamento-${game.slug}.ics"`,
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
    },
  });
}
