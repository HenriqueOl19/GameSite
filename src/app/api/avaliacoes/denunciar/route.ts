import { reportReview } from "@/lib/avaliacoes/dados";
import { json, noContent, readJson, withUser } from "@/lib/conta/rota";
import { isRecord } from "@/lib/isRecord";

/** Denuncia uma avaliação ({id}); 3 denúncias de pessoas diferentes a escondem. */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    if (!isRecord(v) || !Number.isInteger(v.id) || (v.id as number) <= 0) return json({ error: "inválido" }, 400);
    const result = await reportReview(db, user.id, v.id as number);
    if (result === "own") return json({ error: "própria" }, 400);
    if (result === "missing") return json({ error: "não encontrada" }, 404);
    return noContent();
  });
}
