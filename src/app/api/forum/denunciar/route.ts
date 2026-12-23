import { json, noContent, readJson, withUser } from "@/lib/conta/rota";
import { report } from "@/lib/forum/dados";
import { validId } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";

/** Denuncia um tópico ou uma resposta ({kind, id}); 3 pessoas diferentes escondem. */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    if (!isRecord(v) || (v.kind !== "topic" && v.kind !== "reply") || !validId(v.id)) return json({ error: "inválido" }, 400);
    const result = await report(db, user.id, v.kind, v.id);
    if (result === "own") return json({ error: "própria" }, 400);
    if (result === "missing") return json({ error: "não encontrada" }, 404);
    return noContent();
  });
}
