"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useConta } from "@/lib/browser/conta";
import { fetchTopics, type TopicsPage } from "@/lib/browser/forum";
import { TopicRow } from "./TopicRow";

/** Bloco "Fórum" na página do jogo: os 3 tópicos de atividade mais recente. */
export function ForumPreview({ slug }: { slug: string }) {
  const conta = useConta();
  const [data, setData] = useState<TopicsPage | null>(null);

  useEffect(() => {
    if (conta.status === "loading" || conta.status === "off") return;
    let alive = true;
    fetchTopics(slug, { limit: 3 })
      .then((page) => alive && setData(page))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [slug, conta.status]);

  if (conta.status === "off" || !data) return null;
  const all = `/jogo/${slug}/forum`;

  return (
    <section className="mt-12" aria-labelledby="forum-titulo">
      <h2 id="forum-titulo" className="mb-4 flex items-center gap-3 font-display text-lg font-bold text-white sm:text-xl">
        <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
        Fórum
      </h2>
      {data.topics.length === 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-sm text-zinc-400">Ninguém abriu um tópico ainda.</p>
          <Link href={all} className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
            Criar o primeiro tópico
          </Link>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {data.topics.map((t) => (
              <TopicRow key={t.id} slug={slug} topic={t} />
            ))}
          </ul>
          <Link href={all} className="mt-4 inline-block rounded-full border border-white/15 px-5 py-2 text-sm font-semibold text-zinc-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
            Ver todos os tópicos
          </Link>
        </>
      )}
    </section>
  );
}
