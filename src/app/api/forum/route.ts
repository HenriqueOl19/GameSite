import { getAuth } from "@/lib/conta/auth";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { json, optionalUser, readJson, withUser } from "@/lib/conta/rota";
import { onTopic } from "@/lib/avisos/eventos";
import { createTopic, listTopics, TOPICS_PAGE } from "@/lib/forum/dados";
import { fail, moderationOff, spendSubmission, validSlug, verifyPost } from "@/lib/forum/publicar";
import { isAnyForumTag, isForumTag } from "@/lib/forum/tags";
import { isRecord } from "@/lib/isRecord";
import { moderationEnabled } from "@/lib/moderacao/openai";

const int = (v: string | null, fallback: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};

/** Tópicos do jogo (?jogo&etiqueta&desde&limite), abertos a todos. */
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const slug = p.get("jogo");
  if (!validSlug(slug)) return json({ error: "jogo inválido" }, 400);
  if (!getAuth()) return json({ enabled: false, signedIn: false, topics: [], hasMore: false });
  try {
    const user = await optionalUser(request);
    const tag = p.get("etiqueta");
    const page = await listTopics(getPool() as unknown as Db, slug, user?.id ?? null, {
      tag: isAnyForumTag(tag) ? tag : undefined,
      offset: int(p.get("desde"), 0),
      limit: Math.min(Math.max(int(p.get("limite"), TOPICS_PAGE), 1), TOPICS_PAGE),
    });
    return json({ enabled: moderationEnabled(), signedIn: Boolean(user), ...page });
  } catch {
    return json({ error: "indisponível" }, 503);
  }
}

/** Cria um tópico: regras + moderação antes de salvar. */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const off = moderationOff();
    if (off) return off;
    const v = await readJson(request);
    if (!isRecord(v) || !validSlug(v.jogo) || typeof v.gameName !== "string" || !v.gameName.trim() || !isForumTag(v.tag) || typeof v.title !== "string" || typeof v.body !== "string")
      return fail(400, "invalido", "Confira a etiqueta, o título e o texto.");
    const limit = await spendSubmission(db, user.id);
    if (limit) return limit;
    const checked = await verifyPost("topic", { title: v.title, body: v.body });
    if (!checked.ok) return checked.response;
    const topic = await createTopic(db, user.id, {
      slug: v.jogo,
      gameName: v.gameName.trim().slice(0, 200),
      tag: v.tag,
      title: checked.value.title!,
      body: checked.value.body,
      spoiler: v.spoiler === true,
    });
    await onTopic(db, user.id, topic);
    return json({ topic }, 201);
  });
}
