import { json, noContent, readJson, withUser } from "@/lib/conta/rota";
import { fail, moderationOff, spendSubmission, validId } from "@/lib/forum/publicar";
import { deleteList, getList, updateList } from "@/lib/listas/dados";
import { refreshListPages, verifyList } from "@/lib/listas/publicar";
import { listPath } from "@/lib/listas/slug";

const idOf = async (ctx: RouteContext<"/api/listas/[id]">) => {
  const n = Number((await ctx.params).id);
  return validId(n) ? n : null;
};

/** A lista para editar (só o dono). */
export async function GET(request: Request, ctx: RouteContext<"/api/listas/[id]">) {
  return withUser(request, async (user, db) => {
    const id = await idOf(ctx);
    const list = id ? await getList(db, id, user.id) : null;
    if (!list || !list.mine) return json({ error: "não encontrada" }, 404);
    return json({ list });
  });
}

export async function PUT(request: Request, ctx: RouteContext<"/api/listas/[id]">) {
  return withUser(request, async (user, db) => {
    const off = moderationOff();
    if (off) return off;
    const id = await idOf(ctx);
    if (!id) return json({ error: "não encontrada" }, 404);
    const raw = await readJson(request);
    const limit = await spendSubmission(db, user.id);
    if (limit) return limit;
    const checked = await verifyList(raw);
    if (!checked.ok) return checked.response;
    if (!(await updateList(db, user.id, id, checked.value))) return fail(404, "nao-encontrada", "Lista não encontrada.");
    refreshListPages();
    return json({ id, path: listPath(id, checked.value.title) });
  });
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/listas/[id]">) {
  return withUser(request, async (user, db) => {
    const id = await idOf(ctx);
    if (!id || !(await deleteList(db, user.id, id))) return json({ error: "não encontrada" }, 404);
    refreshListPages();
    return noContent();
  });
}
