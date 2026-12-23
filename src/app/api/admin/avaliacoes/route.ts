import { isAdmin } from "@/lib/avaliacoes/admin";
import { adminDeleteReview, listHidden, restoreReview } from "@/lib/avaliacoes/dados";
import type { Db } from "@/lib/conta/dados";
import { json, noContent, readJson, withUser } from "@/lib/conta/rota";
import { isRecord } from "@/lib/isRecord";

type Handler = Parameters<typeof withUser>[1];
type User = Parameters<Handler>[0];

/** Só para quem está em ADMIN_EMAILS; para os outros a rota "não existe" (404). */
function asAdmin(request: Request, fn: (db: Db) => Promise<Response>) {
  return withUser(request, async (user: User, db) => (isAdmin(user.email) ? fn(db) : json({ error: "não encontrado" }, 404)));
}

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
