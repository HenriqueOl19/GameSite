import { isRecord } from "@/lib/isRecord";
import { json, readJson, withUser } from "@/lib/conta/rota";
import { getTaste, setTaste } from "@/lib/perfil/dados";
import { parseGosto } from "@/lib/perfil/gosto";

/** O gosto de quem está conectado: { gosto } (null quando nunca foi salvo). */
export async function GET(request: Request) {
  return withUser(request, async (user, db) => json({ gosto: await getTaste(db, user.id) }));
}

/** Troca o gosto: { gosto: { gosta, evita, amados, feitoEm, puladoEm } }. */
export async function PUT(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    const gosto = isRecord(v) && isRecord(v.gosto) ? parseGosto({ ...v.gosto, v: 1 }) : null;
    if (!gosto) return json({ error: "inválido" }, 400);
    await setTaste(db, user.id, gosto);
    return json({ gosto });
  });
}
