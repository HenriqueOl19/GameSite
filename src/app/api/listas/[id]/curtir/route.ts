import { json, readJson, withUser } from "@/lib/conta/rota";
import { validId } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";
import { setLike } from "@/lib/listas/dados";
import { refreshListPages } from "@/lib/listas/publicar";

/** Curtir ({on: true}) ou descurtir ({on: false}). */
export async function POST(request: Request, ctx: RouteContext<"/api/listas/[id]/curtir">) {
  return withUser(request, async (user, db) => {
    const id = Number((await ctx.params).id);
    const v = await readJson(request);
    if (!validId(id) || !isRecord(v) || typeof v.on !== "boolean") return json({ error: "inválido" }, 400);
    const r = await setLike(db, user.id, id, v.on);
    if (r === "missing") return json({ error: "não encontrada" }, 404);
    if (r === "own") return json({ error: "Não dá para curtir a própria lista." }, 403);
    refreshListPages();
    return json(r);
  });
}

/** Se quem está conectado curtiu a lista e se ela é sua. */
export async function GET(request: Request, ctx: RouteContext<"/api/listas/[id]/curtir">) {
  return withUser(request, async (user, db) => {
    const id = Number((await ctx.params).id);
    if (!validId(id)) return json({ error: "inválido" }, 400);
    const r = await db.query<{ liked: boolean; mine: boolean }>(
      `select exists(select 1 from list_likes where list_id = $1 and user_id = $2) as liked, exists(select 1 from community_lists where id = $1 and user_id = $2) as mine`,
      [id, user.id],
    );
    return json(r.rows[0] ?? { liked: false, mine: false });
  });
}
