/** Chamadas do fórum a partir do navegador. */
import type { ForumTag } from "@/lib/forum/tags";

export type TopicSummary = {
  id: number; title: string; tag: ForumTag; spoiler: boolean; author: string | null; authorHandle: string | null; image: string | null; replies: number;
  solved: boolean; lastActivityAt: number; createdAt: number; mine: boolean; hidden: boolean; deleted: boolean;
};
export type Topic = TopicSummary & { slug: string; gameName: string; body: string; edited: boolean; solutionId: number | null };
export type Reply = {
  id: number; author: string; authorHandle: string; image: string | null; body: string; spoiler: boolean; createdAt: number; edited: boolean;
  mine: boolean; hidden: boolean; helpful: number; votedByMe: boolean; solution: boolean;
};
export type TopicsPage = { enabled: boolean; signedIn: boolean; topics: TopicSummary[]; hasMore: boolean };
export type TopicPage = { enabled: boolean; signedIn: boolean; topic: Topic; solution: Reply | null; replies: Reply[]; hasMore: boolean };
export type TopicValues = { tag: ForumTag; title: string; body: string; spoiler: boolean };
export type Sent<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

const OFFLINE = "Não deu para enviar agora. Tente de novo.";

async function send<T>(url: string, method: string, body?: unknown): Promise<Sent<T>> {
  try {
    const res = await fetch(url, {
      method,
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (res.ok) return { ok: true, data: data as T };
    const message = (data as { message?: string } | null)?.message ?? (res.status === 401 ? "Entre de novo para participar." : OFFLINE);
    return { ok: false, status: res.status, message };
  } catch {
    return { ok: false, status: 0, message: OFFLINE };
  }
}

export async function fetchTopics(slug: string, opts: { tag?: ForumTag; offset?: number; limit?: number } = {}): Promise<TopicsPage> {
  const qs = new URLSearchParams({ jogo: slug });
  if (opts.tag) qs.set("etiqueta", opts.tag);
  if (opts.offset) qs.set("desde", String(opts.offset));
  if (opts.limit) qs.set("limite", String(opts.limit));
  const res = await fetch(`/api/forum?${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`status ${res.status}`);
  return (await res.json()) as TopicsPage;
}

/** null quando o tópico não existe. */
export async function fetchTopic(id: number, offset = 0): Promise<TopicPage | null> {
  const res = await fetch(`/api/forum/topico?id=${id}${offset ? `&desde=${offset}` : ""}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`status ${res.status}`);
  return (await res.json()) as TopicPage;
}

export const createTopic = (slug: string, gameName: string, v: TopicValues) =>
  send<{ topic: Topic }>("/api/forum", "POST", { jogo: slug, gameName, ...v });
export const updateTopic = (id: number, v: TopicValues) => send<{ topic: Topic }>("/api/forum/topico", "PATCH", { id, ...v });
export const deleteTopic = (id: number) => send<null>(`/api/forum/topico?id=${id}`, "DELETE");
export const createReply = (topicId: number, body: string, spoiler: boolean) => send<{ reply: Reply }>("/api/forum/respostas", "POST", { topicId, body, spoiler });
export const updateReply = (id: number, body: string, spoiler: boolean) => send<{ reply: Reply }>("/api/forum/respostas", "PATCH", { id, body, spoiler });
export const deleteReply = (id: number) => send<null>(`/api/forum/respostas?id=${id}`, "DELETE");
export const reportForum = (kind: "topic" | "reply", id: number) => send<null>("/api/forum/denunciar", "POST", { kind, id });
