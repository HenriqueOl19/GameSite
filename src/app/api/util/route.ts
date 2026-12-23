import { json, readJson, withUser } from "@/lib/conta/rota";
import { setHelpful } from "@/lib/comunidade/util";
import { validId } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";

/** Liga/desliga o voto "Útil" ({tipo: "review" | "reply", id, on}); responde a contagem nova. */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    if (!isRecord(v) || (v.tipo !== "review" && v.tipo !== "reply") || !validId(v.id) || typeof v.on !== "boolean")
      return json({ error: "inválido" }, 400);
    const result = await setHelpful(db, user.id, v.tipo, v.id, v.on);
    if (result === "own") return json({ error: "próprio" }, 403);
    if (result === "missing") return json({ error: "não encontrado" }, 404);
    return json(result);
  });
}
