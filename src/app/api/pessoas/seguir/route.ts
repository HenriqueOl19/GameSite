import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { json, noContent, optionalUser, readJson, withUser } from "@/lib/conta/rota";
import { handleCode } from "@/lib/comunidade/handle";
import { isRecord } from "@/lib/isRecord";
import { follow, followState, unfollow } from "@/lib/pessoas/dados";

const codeOf = (v: unknown) => (typeof v === "string" ? handleCode(v) : null);

/** Seguidores do perfil (?u=handle) e se quem está vendo já segue. */
export async function GET(request: Request) {
  const code = codeOf(new URL(request.url).searchParams.get("u"));
  if (!code) return json({ error: "não encontrado" }, 404);
  const user = await optionalUser(request);
  try {
    const state = await followState(getPool() as unknown as Db, user?.id ?? null, code);
    return state ? json(state) : json({ error: "não encontrado" }, 404);
  } catch {
    return json({ error: "indisponível" }, 503);
  }
}

/** Segue o perfil: { u: handle }. */
export async function PUT(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    const code = isRecord(v) ? codeOf(v.u) : null;
    if (!code) return json({ error: "inválido" }, 400);
    const r = await follow(db, user.id, code);
    if (r === "self") return json({ error: "não dá para seguir a si mesmo" }, 400);
    if (r === "missing") return json({ error: "não encontrado" }, 404);
    if (r === "limit") return json({ error: "limite de pessoas seguidas" }, 409);
    return noContent();
  });
}

/** Deixa de seguir: { u: handle }. */
export async function DELETE(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    const code = isRecord(v) ? codeOf(v.u) : null;
    if (!code) return json({ error: "inválido" }, 400);
    await unfollow(db, user.id, code);
    return noContent();
  });
}
