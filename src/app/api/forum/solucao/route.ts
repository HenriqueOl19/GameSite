import { onSolution } from "@/lib/avisos/eventos";
import { json, noContent, readJson, withUser } from "@/lib/conta/rota";
import { setSolution } from "@/lib/forum/dados";
import { validId } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";

/** O autor do tópico marca a resposta que resolveu ({topico, resposta}) ou desmarca (resposta: null). */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    if (!isRecord(v) || !validId(v.topico) || !(v.resposta === null || validId(v.resposta))) return json({ error: "inválido" }, 400);
    const result = await setSolution(db, user.id, v.topico, v.resposta as number | null);
    if (result === "forbidden") return json({ error: "só quem criou o tópico" }, 403);
    if (result === "missing") return json({ error: "não encontrado" }, 404);
    if (v.resposta !== null) await onSolution(db, user.id, v.topico, v.resposta as number);
    return noContent();
  });
}
