import { getAuth } from "@/lib/conta/auth";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { json, noContent, optionalUser, readJson, withUser } from "@/lib/conta/rota";
import { deleteTopic, getReply, getTopic, listReplies, updateTopic } from "@/lib/forum/dados";
import { fail, moderationOff, spendSubmission, validId, verifyPost } from "@/lib/forum/publicar";
import { isForumTag } from "@/lib/forum/tags";
import { isRecord } from "@/lib/isRecord";
import { moderationEnabled } from "@/lib/moderacao/openai";

/** Um tópico, a resposta que resolveu (à parte, para o destaque) e as respostas (?id&desde). Escondido de outra pessoa: só o aviso, sem respostas. */
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const id = Number(p.get("id"));
  if (!validId(id)) return json({ error: "inválido" }, 400);
  if (!getAuth()) return json({ error: "não encontrado" }, 404);
  try {
    const db = getPool() as unknown as Db;
    const user = await optionalUser(request);
    const topic = await getTopic(db, id, user?.id ?? null);
    if (!topic) return json({ error: "não encontrado" }, 404);
    const desde = Number(p.get("desde"));
    const page = topic.hidden && !topic.mine ? { replies: [], hasMore: false } : await listReplies(db, id, user?.id ?? null, Number.isInteger(desde) && desde > 0 ? desde : 0);
    const solution = topic.solutionId && !(topic.hidden && !topic.mine) ? await getReply(db, topic.solutionId, user?.id ?? null) : null;
    return json({ enabled: moderationEnabled(), signedIn: Boolean(user), topic, solution, ...page });
  } catch {
    return json({ error: "indisponível" }, 503);
  }
}

/** Edita o seu tópico (passa pela verificação de novo). */
export async function PATCH(request: Request) {
  return withUser(request, async (user, db) => {
    const off = moderationOff();
    if (off) return off;
    const v = await readJson(request);
    if (!isRecord(v) || !validId(v.id) || !isForumTag(v.tag) || typeof v.title !== "string" || typeof v.body !== "string")
      return fail(400, "invalido", "Confira a etiqueta, o título e o texto.");
    const limit = await spendSubmission(db, user.id);
    if (limit) return limit;
    const checked = await verifyPost("topic", { title: v.title, body: v.body });
    if (!checked.ok) return checked.response;
    const topic = await updateTopic(db, user.id, v.id, { slug: "", gameName: "", tag: v.tag, title: checked.value.title!, body: checked.value.body, spoiler: v.spoiler === true });
    return topic ? json({ topic }) : json({ error: "não encontrado" }, 404);
  });
}

/** Apaga o seu tópico (?id). */
export async function DELETE(request: Request) {
  return withUser(request, async (user, db) => {
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!validId(id)) return json({ error: "inválido" }, 400);
    return (await deleteTopic(db, user.id, id)) ? noContent() : json({ error: "não encontrado" }, 404);
  });
}
