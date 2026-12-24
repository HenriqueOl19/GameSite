import { onReply } from "@/lib/avisos/eventos";
import { json, noContent, readJson, withUser } from "@/lib/conta/rota";
import { createReply, deleteReply, updateReply } from "@/lib/forum/dados";
import { fail, moderationOff, spendSubmission, validId, verifyPost } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";

/** Responde a um tópico ({topicId, body, spoiler}). */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const off = moderationOff();
    if (off) return off;
    const v = await readJson(request);
    if (!isRecord(v) || !validId(v.topicId) || typeof v.body !== "string") return fail(400, "invalido", "Confira o texto.");
    const limit = await spendSubmission(db, user.id);
    if (limit) return limit;
    const checked = await verifyPost("reply", { body: v.body });
    if (!checked.ok) return checked.response;
    const reply = await createReply(db, user.id, v.topicId, { body: checked.value.body, spoiler: v.spoiler === true });
    if (reply === "closed") return fail(409, "fechado", "Este tópico não aceita respostas.");
    if (reply === "missing") return json({ error: "não encontrado" }, 404);
    await onReply(db, user.id, v.topicId, reply.id);
    return json({ reply }, 201);
  });
}

/** Edita a sua resposta ({id, body, spoiler}); passa pela verificação de novo. */
export async function PATCH(request: Request) {
  return withUser(request, async (user, db) => {
    const off = moderationOff();
    if (off) return off;
    const v = await readJson(request);
    if (!isRecord(v) || !validId(v.id) || typeof v.body !== "string") return fail(400, "invalido", "Confira o texto.");
    const limit = await spendSubmission(db, user.id);
    if (limit) return limit;
    const checked = await verifyPost("reply", { body: v.body });
    if (!checked.ok) return checked.response;
    const reply = await updateReply(db, user.id, v.id, { body: checked.value.body, spoiler: v.spoiler === true });
    return reply ? json({ reply }) : json({ error: "não encontrado" }, 404);
  });
}

/** Apaga a sua resposta (?id). */
export async function DELETE(request: Request) {
  return withUser(request, async (user, db) => {
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!validId(id)) return json({ error: "inválido" }, 400);
    return (await deleteReply(db, user.id, id)) ? noContent() : json({ error: "não encontrado" }, 404);
  });
}
