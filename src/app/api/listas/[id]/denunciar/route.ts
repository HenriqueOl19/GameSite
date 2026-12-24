import { json, noContent, withUser } from "@/lib/conta/rota";
import { validId } from "@/lib/forum/publicar";
import { reportList } from "@/lib/listas/dados";
import { refreshListPages } from "@/lib/listas/publicar";

export async function POST(request: Request, ctx: RouteContext<"/api/listas/[id]/denunciar">) {
  return withUser(request, async (user, db) => {
    const id = Number((await ctx.params).id);
    if (!validId(id)) return json({ error: "inválido" }, 400);
    const r = await reportList(db, user.id, id);
    if (r === "missing") return json({ error: "não encontrada" }, 404);
    if (r === "own") return json({ error: "Não dá para denunciar a própria lista." }, 403);
    refreshListPages();
    return noContent();
  });
}
