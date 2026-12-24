import { shortName } from "@/lib/avaliacoes/nome";
import type { Db } from "@/lib/conta/dados";
import type { Topic } from "@/lib/forum/dados";
import { notify, notifyMany } from "./dados";
import { followerIds } from "./seguir";

type Ctx = { topic_owner: string | null; title: string; slug: string; reply_owner: string; replier_name: string | null };

/** Tópico e resposta juntos; null se algum não existir. */
async function context(db: Db, topicId: number, replyId: number): Promise<Ctx | null> {
  const r = await db.query<Ctx>(
    `select t.user_id as topic_owner, t.title, t.slug, r.user_id as reply_owner, u.name as replier_name
     from forum_topics t join forum_replies r on r.topic_id = t.id left join "user" u on u.id = r.user_id
     where t.id = $1 and r.id = $2 and not t.deleted`,
    [topicId, replyId],
  );
  return r.rows[0] ?? null;
}

const replyHref = (c: Ctx, topicId: number, replyId: number) => `/jogo/${c.slug}/forum/${topicId}#resposta-${replyId}`;

/** Avisa o autor do tópico sobre uma resposta nova (menos quando ele mesmo respondeu). */
export async function onReply(db: Db, replierId: string, topicId: number, replyId: number): Promise<void> {
  try {
    const c = await context(db, topicId, replyId);
    if (!c?.topic_owner || c.topic_owner === replierId) return;
    const who = shortName(c.replier_name ?? "");
    await notify(db, c.topic_owner, {
      kind: "resposta",
      key: `resposta:${replyId}`,
      text: `${who} respondeu ao seu tópico “${c.title}”`,
      href: replyHref(c, topicId, replyId),
    });
  } catch {
    // Avisar nunca impede a resposta de ser publicada.
  }
}

/** Avisa o autor da resposta marcada como a que resolveu (menos o próprio dono do tópico). */
export async function onSolution(db: Db, ownerId: string, topicId: number, replyId: number): Promise<void> {
  try {
    const c = await context(db, topicId, replyId);
    if (!c || c.reply_owner === ownerId) return;
    await notify(db, c.reply_owner, {
      kind: "solucao",
      key: `solucao:${replyId}`,
      text: `Sua resposta em “${c.title}” foi marcada como a que resolveu`,
      href: replyHref(c, topicId, replyId),
    });
  } catch {
    // idem
  }
}

/** Avisa quem segue o jogo sobre um tópico novo. */
export async function onTopic(db: Db, authorId: string, topic: Topic): Promise<void> {
  try {
    const ids = await followerIds(db, topic.slug, authorId);
    await notifyMany(db, ids, {
      kind: "topico",
      key: `topico:${topic.id}`,
      text: `Novo tópico em ${topic.gameName}: “${topic.title}”`,
      href: `/jogo/${topic.slug}/forum/${topic.id}`,
    });
  } catch {
    // idem
  }
}
