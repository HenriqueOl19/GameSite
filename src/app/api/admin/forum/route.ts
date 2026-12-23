import { asAdmin } from "@/lib/conta/adminRota";
import { json, noContent, readJson } from "@/lib/conta/rota";
import { adminDeleteForum, listHiddenForum, restoreForum } from "@/lib/forum/dados";
import { validId } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";

const isKind = (v: unknown): v is "topic" | "reply" => v === "topic" || v === "reply";

/** Tópicos e respostas escondidos por denúncias. */
export async function GET(request: Request) {
  return asAdmin(request, async (db) => json({ hidden: await listHiddenForum(db) }));
}

/** Restaura ({kind, id}). */
export async function POST(request: Request) {
  return asAdmin(request, async (db) => {
    const v = await readJson(request);
    if (!isRecord(v) || !isKind(v.kind) || !validId(v.id)) return json({ error: "inválido" }, 400);
    await restoreForum(db, v.kind, v.id);
    return noContent();
  });
}

/** Apaga de vez (?kind&id). */
export async function DELETE(request: Request) {
  return asAdmin(request, async (db) => {
    const p = new URL(request.url).searchParams;
    const kind = p.get("kind");
    const id = Number(p.get("id"));
    if (!isKind(kind) || !validId(id)) return json({ error: "inválido" }, 400);
    await adminDeleteForum(db, kind, id);
    return noContent();
  });
}
