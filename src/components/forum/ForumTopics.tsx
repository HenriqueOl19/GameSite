"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useConta } from "@/lib/browser/conta";
import { createTopic, fetchTopics, type TopicsPage } from "@/lib/browser/forum";
import { FORUM_TAGS, FORUM_TAG_LABEL, type ForumTag } from "@/lib/forum/tags";
import { SignInPrompt } from "./SignInPrompt";
import { TopicForm } from "./TopicForm";
import { TopicRow } from "./TopicRow";

const chip = (on: boolean) =>
  `rounded-full px-3 py-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300 ${on ? "bg-white text-zinc-950" : "border border-white/15 text-zinc-200 hover:bg-white/10"}`;

/** Lista de tópicos do jogo, filtros por etiqueta e "Novo tópico". */
export function ForumTopics({ slug, gameName }: { slug: string; gameName: string }) {
  const conta = useConta();
  const router = useRouter();
  const [tag, setTag] = useState<ForumTag | undefined>(undefined);
  const [data, setData] = useState<TopicsPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [writing, setWriting] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (conta.status === "loading" || conta.status === "off") return;
    let alive = true;
    fetchTopics(slug, { tag })
      .then((page) => alive && (setData(page), setFailed(false)))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [slug, tag, conta.status]);

  if (conta.status === "off") return <p className="mt-6 text-zinc-300">O fórum ainda não está disponível.</p>;
  if (failed) return <p role="alert" className="mt-6 text-rose-300">Não foi possível carregar o fórum agora.</p>;

  const choose = (t: ForumTag | undefined) => {
    if (t === tag) return;
    setTag(t);
    setData(null);
  };
  const more = async () => {
    if (!data) return;
    setLoadingMore(true);
    try {
      const page = await fetchTopics(slug, { tag, offset: data.topics.length });
      setData((d) => (d ? { ...d, topics: [...d.topics, ...page.topics], hasMore: page.hasMore } : d));
    } finally {
      setLoadingMore(false);
    }
  };
  const publish = async (v: Parameters<typeof createTopic>[2]) => {
    const res = await createTopic(slug, gameName, v);
    if (!res.ok) return res.message;
    router.push(`/jogo/${slug}/forum/${res.data.topic.id}`);
    return null;
  };

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Filtrar por etiqueta" className="flex flex-wrap gap-2">
          <button type="button" role="radio" aria-checked={tag === undefined} onClick={() => choose(undefined)} className={chip(tag === undefined)}>
            Todos
          </button>
          {FORUM_TAGS.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={tag === t} onClick={() => choose(t)} className={chip(tag === t)}>
              {FORUM_TAG_LABEL[t]}
            </button>
          ))}
        </div>
        {data?.enabled && conta.status === "user" && !writing && (
          <button type="button" onClick={() => setWriting(true)} className="bg-brand-gradient rounded-full px-5 py-2 text-sm font-bold text-zinc-950 focus-visible:outline-2 focus-visible:outline-cyan-300">
            Novo tópico
          </button>
        )}
      </div>

      {data?.enabled && conta.status === "anon" && <SignInPrompt providers={conta.providers} />}
      {writing && <TopicForm onSubmit={publish} onCancel={() => setWriting(false)} />}

      {!data ? (
        <div role="status" aria-label="Carregando tópicos" className="h-40 animate-pulse rounded-2xl bg-zinc-800/60 motion-reduce:animate-none" />
      ) : data.topics.length === 0 ? (
        <p className="text-sm text-zinc-400">Ninguém abriu um tópico ainda.</p>
      ) : (
        <ul className="space-y-3">
          {data.topics.map((t) => (
            <TopicRow key={t.id} slug={slug} topic={t} />
          ))}
        </ul>
      )}

      {data?.hasMore && (
        <button type="button" onClick={() => void more()} disabled={loadingMore} className="pixel-corners border border-white/15 px-5 py-2 text-sm font-semibold text-zinc-100 hover:bg-white/10 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-300">
          Ver mais tópicos
        </button>
      )}
    </div>
  );
}
