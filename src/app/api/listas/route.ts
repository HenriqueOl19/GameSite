import { handleCode } from "@/lib/comunidade/handle";
import { getAuth } from "@/lib/conta/auth";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { json, optionalUser, readJson, withUser } from "@/lib/conta/rota";
import { fail, moderationOff, spendSubmission, validSlug } from "@/lib/forum/publicar";
import { countUserLists, createList, likedLists, listsOfUser, listsWithGame, MAX_LISTS_PER_USER, userIdByCode } from "@/lib/listas/dados";
import { refreshListPages, verifyList } from "@/lib/listas/publicar";
import { listPath } from "@/lib/listas/slug";

/** ?jogo=<slug> (listas com o jogo), ?autor=<handle> (listas da pessoa) ou ?minhas=1 (as minhas e as que curti). */
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  if (!getAuth()) return json({ lists: [] });
  try {
    const db = getPool() as unknown as Db;
    const jogo = p.get("jogo");
    if (jogo !== null) {
      if (!validSlug(jogo)) return json({ error: "jogo inválido" }, 400);
      return json({ lists: await listsWithGame(db, jogo) });
    }
    const viewer = await optionalUser(request);
    const autor = p.get("autor");
    if (autor !== null) {
      const code = handleCode(autor);
      const owner = code ? await userIdByCode(db, code) : null;
      if (!owner) return json({ lists: [], mine: false });
      return json({ lists: await listsOfUser(db, owner, viewer?.id ?? null), mine: viewer?.id === owner });
    }
    if (p.get("minhas") === "1") {
      if (!viewer) return json({ error: "entre na sua conta" }, 401);
      const [mine, liked] = await Promise.all([listsOfUser(db, viewer.id, viewer.id), likedLists(db, viewer.id)]);
      return json({ mine, liked });
    }
    return json({ error: "inválido" }, 400);
  } catch {
    return json({ error: "indisponível" }, 503);
  }
}

/** Cria uma lista: regras + moderação antes de salvar. */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const off = moderationOff();
    if (off) return off;
    const raw = await readJson(request);
    if ((await countUserLists(db, user.id)) >= MAX_LISTS_PER_USER) return fail(409, "limite", `Você já tem ${MAX_LISTS_PER_USER} listas. Exclua alguma para criar outra.`);
    const limit = await spendSubmission(db, user.id);
    if (limit) return limit;
    const checked = await verifyList(raw);
    if (!checked.ok) return checked.response;
    const id = await createList(db, user.id, checked.value);
    refreshListPages();
    return json({ id, path: listPath(id, checked.value.title) }, 201);
  });
}
