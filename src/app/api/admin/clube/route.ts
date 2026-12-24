import { getJogosPorSlugs } from "@/lib/catalog/catalog";
import { getClubPage, replaceCandidate } from "@/lib/clube/dados";
import { isMonth } from "@/lib/clube/datas";
import { asAdmin } from "@/lib/conta/adminRota";
import { json, noContent, readJson } from "@/lib/conta/rota";
import { validSlug } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";

/** O jogo do mês e os candidatos do próximo (quando a votação está aberta). */
export async function GET(request: Request) {
  return asAdmin(request, async (db) => json(await getClubPage(db, Date.now())));
}

/** Troca um candidato: { month, old, slug }. */
export async function PUT(request: Request) {
  return asAdmin(request, async (db) => {
    const v = await readJson(request);
    if (!isRecord(v) || !isMonth(v.month) || !validSlug(v.old) || !validSlug(v.slug)) return json({ error: "inválido" }, 400);
    const [game] = await getJogosPorSlugs([v.slug]);
    if (!game) return json({ error: "jogo não encontrado" }, 404);
    return (await replaceCandidate(db, v.month, v.old, game)) ? noContent() : json({ error: "candidato não encontrado" }, 404);
  });
}
