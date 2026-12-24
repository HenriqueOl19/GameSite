import { asAdmin } from "@/lib/conta/adminRota";
import { json, noContent, readJson } from "@/lib/conta/rota";
import { validId } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";
import { adminDeleteList, listHiddenLists, restoreList } from "@/lib/listas/dados";
import { refreshListPages } from "@/lib/listas/publicar";

/** Listas escondidas por denúncias. */
export async function GET(request: Request) {
  return asAdmin(request, async (db) => json({ hidden: await listHiddenLists(db) }));
}

/** Restaura ({id}). */
export async function POST(request: Request) {
  return asAdmin(request, async (db) => {
    const v = await readJson(request);
    if (!isRecord(v) || !validId(v.id)) return json({ error: "inválido" }, 400);
    await restoreList(db, v.id);
    refreshListPages();
    return noContent();
  });
}

/** Apaga de vez (?id). */
export async function DELETE(request: Request) {
  return asAdmin(request, async (db) => {
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!validId(id)) return json({ error: "inválido" }, 400);
    await adminDeleteList(db, id);
    refreshListPages();
    return noContent();
  });
}
