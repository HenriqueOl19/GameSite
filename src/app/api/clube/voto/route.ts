import { castVote, voteResults } from "@/lib/clube/dados";
import { clubMonth, nextMonth } from "@/lib/clube/datas";
import { json, readJson, withUser } from "@/lib/conta/rota";
import { validSlug } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";

/** Vota (ou troca o voto) num candidato do próximo mês: { slug }. Devolve o resultado parcial. */
export async function PUT(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    if (!isRecord(v) || !validSlug(v.slug)) return json({ error: "inválido" }, 400);
    const now = Date.now();
    const r = await castVote(db, user.id, v.slug, now);
    if (r === "closed") return json({ error: "votação fechada" }, 409);
    if (r === "invalid") return json({ error: "inválido" }, 400);
    return json({ vote: v.slug, results: await voteResults(db, nextMonth(clubMonth(now))) });
  });
}
