import { adminDeleteReview, listHidden, restoreReview } from "@/lib/avaliacoes/dados";
import { asAdmin } from "@/lib/conta/adminRota";
import { json, noContent, readJson } from "@/lib/conta/rota";
import { isRecord } from "@/lib/isRecord";

const validId = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;

/** Avaliações escondidas por denúncias. */
export async function GET(request: Request) {
  return asAdmin(request, async (db) => json({ hidden: await listHidden(db) }));
}

/** Restaura ({id}): volta a aparecer e zera as denúncias. */
export async function POST(request: Request) {
  return asAdmin(request, async (db) => {
    const v = await readJson(request);
    if (!isRecord(v) || !validId(v.id)) return json({ error: "inválido" }, 400);
    await restoreReview(db, v.id);
    return noContent();
  });
}

/** Apaga de vez (?id=). */
export async function DELETE(request: Request) {
  return asAdmin(request, async (db) => {
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!validId(id)) return json({ error: "inválido" }, 400);
    await adminDeleteReview(db, id);
    return noContent();
  });
}
