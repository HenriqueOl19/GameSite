import { markRead } from "@/lib/avisos/dados";
import { json, noContent, readJson, withUser } from "@/lib/conta/rota";
import { validId } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";

/** Marca um aviso ({id}) ou todos ({}) como lidos. */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    if (!isRecord(v) || (v.id !== undefined && !validId(v.id))) return json({ error: "inválido" }, 400);
    await markRead(db, user.id, v.id as number | undefined);
    return noContent();
  });
}
