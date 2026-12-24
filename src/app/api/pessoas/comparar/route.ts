import { json, withUser } from "@/lib/conta/rota";
import { handleCode } from "@/lib/comunidade/handle";
import { getComparison } from "@/lib/pessoas/compararDados";

/** Compara a minha lista com a de outra pessoa (?u=handle). */
export async function GET(request: Request) {
  return withUser(request, async (user, db) => {
    const code = handleCode(new URL(request.url).searchParams.get("u") ?? "");
    if (!code) return json({ error: "não encontrado" }, 404);
    const r = await getComparison(db, user.id, code);
    if (r.status !== "ok") {
      if (r.status === "hidden") return json({ error: "lista escondida" }, 403);
      if (r.status === "self") return json({ error: "é você" }, 400);
      return json({ error: "não encontrado" }, 404);
    }
    return json({ person: r.person, result: r.result });
  });
}
