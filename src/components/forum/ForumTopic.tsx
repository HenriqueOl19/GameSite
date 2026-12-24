"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useConta } from "@/lib/browser/conta";
import {
  createReply,
  deleteReply,
  deleteTopic,
  fetchTopic,
  reportForum,
  updateReply,
  updateTopic,
  type Reply,
  type TopicPage,
} from "@/lib/browser/forum";
import { markSolution } from "@/lib/browser/comunidade";
import { timeAgo } from "@/lib/browser/tempo";
import { FORUM_TAG_LABEL } from "@/lib/forum/tags";
import { AuthorName } from "../AuthorName";
import { Avatar } from "../Avatar";
import { HelpfulButton } from "../HelpfulButton";
import { ReplyForm } from "./ReplyForm";
import { SignInPrompt } from "./SignInPrompt";
import { Spoiler } from "./Spoiler";
import { TopicForm } from "./TopicForm";
import { DELETED_TITLE, badge } from "./TopicRow";

const box = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";
const smallBtn = "rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300";
const notice = "rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-100";

type State = { status: "loading" } | { status: "missing" } | { status: "error" } | { status: "ok"; page: TopicPage };

function Byline({ author, handle, image, createdAt, edited }: { author: string | null; handle: string | null; image: string | null; createdAt: number; edited: boolean }) {
  return (
    <div className="flex items-center gap-3">
      {author && <Avatar name={author} image={image} />}
      <p className="text-xs text-zinc-500">
        {author && <AuthorName name={author} handle={handle} className="mr-2 text-sm font-semibold text-white" />}
        {timeAgo(createdAt)}
        {edited && <span className="ml-1">(editado)</span>}
      </p>
    </div>
  );
}

/** Um tópico do fórum com as respostas e o formulário de resposta. */
export function ForumTopic({ slug, id }: { slug: string; id: number }) {
  const conta = useConta();
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [editingTopic, setEditingTopic] = useState(false);
  const [editingReply, setEditingReply] = useState<number | null>(null);
  const [reported, setReported] = useState<Set<string>>(new Set());
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (conta.status === "loading") return;
    let alive = true;
    fetchTopic(id)
      .then((page) => alive && setState(page ? { status: "ok", page } : { status: "missing" }))
      .catch(() => alive && setState({ status: "error" }));
    return () => {
      alive = false;
    };
  }, [id, conta.status]);

  // Link de aviso ("#resposta-12"): as respostas chegam depois do carregamento, então rola até ela quando aparecer.
  const loaded = state.status === "ok";
  useEffect(() => {
    if (!loaded || !/^#resposta-\d+$/.test(window.location.hash)) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [loaded]);

  if (state.status === "loading") return <div role="status" aria-label="Carregando tópico" className="mt-6 h-48 animate-pulse rounded-2xl bg-zinc-800/60 motion-reduce:animate-none" />;
  if (state.status === "missing") return <p className="mt-6 text-zinc-300">Tópico não encontrado.</p>;
  if (state.status === "error") return <p role="alert" className="mt-6 text-rose-300">Não foi possível carregar o tópico agora.</p>;

  const { page } = state;
  const { topic } = page;
  const signedIn = conta.status === "user" && page.signedIn;
  const update = (fn: (p: TopicPage) => TopicPage) => setState((s) => (s.status === "ok" ? { status: "ok", page: fn(s.page) } : s));
  const setReplies = (fn: (r: Reply[]) => Reply[]) => update((p) => ({ ...p, replies: fn(p.replies) }));

  if (topic.hidden && !topic.mine) {
    return <p className={`${box} mt-6 text-zinc-300`}>Este tópico está em revisão.</p>;
  }

  const report = async (kind: "topic" | "reply", targetId: number) => {
    if ((await reportForum(kind, targetId)).ok) setReported((s) => new Set(s).add(`${kind}${targetId}`));
  };
  const reportButton = (kind: "topic" | "reply", targetId: number) =>
    reported.has(`${kind}${targetId}`) ? (
      <span className="text-xs text-zinc-500">Denunciado</span>
    ) : (
      <button type="button" onClick={() => void report(kind, targetId)} className={smallBtn}>
        Denunciar
      </button>
    );

  const removeTopic = async () => {
    if (!window.confirm("Apagar seu tópico? Se já tiver respostas, ele fica como apagado e as respostas continuam.")) return;
    if ((await deleteTopic(topic.id)).ok) router.push(`/jogo/${slug}/forum`);
  };
  const removeReply = async (replyId: number) => {
    if (!window.confirm("Apagar sua resposta?")) return;
    if ((await deleteReply(replyId)).ok) {
      setReplies((r) => r.filter((x) => x.id !== replyId));
      update((p) => ({ ...p, topic: { ...p.topic, replies: Math.max(0, p.topic.replies - 1) } }));
    }
  };
  const more = async () => {
    setLoadingMore(true);
    try {
      const next = await fetchTopic(id, page.replies.length);
      if (next) update((p) => ({ ...p, replies: [...p.replies, ...next.replies], hasMore: next.hasMore }));
    } finally {
      setLoadingMore(false);
    }
  };

  const closed = topic.deleted || topic.hidden;
  const canMark = topic.mine && !closed && page.enabled && signedIn;
  const setSolution = async (r: Reply | null) => {
    if (!(await markSolution(topic.id, r?.id ?? null))) return;
    update((p) => ({
      ...p,
      topic: { ...p.topic, solutionId: r?.id ?? null, solved: r !== null },
      solution: r ? { ...r, solution: true } : null,
      replies: p.replies.map((x) => ({ ...x, solution: x.id === r?.id })),
    }));
  };
  const solutionBadge = <span className={`${badge} bg-emerald-500/20 text-emerald-100`}>✓ Resolveu</span>;

  return (
    <div className="mt-6 space-y-4">
      {editingTopic ? (
        <TopicForm
          initial={{ tag: topic.tag, title: topic.title, body: topic.body, spoiler: topic.spoiler }}
          onCancel={() => setEditingTopic(false)}
          onSubmit={async (v) => {
            const res = await updateTopic(topic.id, v);
            if (!res.ok) return res.message;
            update((p) => ({ ...p, topic: { ...p.topic, ...res.data.topic } }));
            setEditingTopic(false);
            return null;
          }}
        />
      ) : (
        <article aria-label="Tópico" className={box}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`${badge} bg-violet-500/20 text-violet-100`}>{FORUM_TAG_LABEL[topic.tag]}</span>
            {topic.spoiler && <span className={`${badge} bg-amber-500/15 text-amber-100`}>Spoiler</span>}
          </div>
          <h1 className={`mt-2 font-display text-2xl font-bold sm:text-3xl ${topic.deleted ? "italic text-zinc-400" : "text-white"}`}>{topic.deleted ? DELETED_TITLE : topic.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Byline author={topic.author} handle={topic.authorHandle} image={topic.image} createdAt={topic.createdAt} edited={topic.edited} />
            <div className="ml-auto flex gap-2">
              {topic.mine && !topic.deleted && page.enabled && (
                <>
                  <button type="button" onClick={() => setEditingTopic(true)} className={smallBtn}>
                    Editar
                  </button>
                  <button type="button" onClick={() => void removeTopic()} className={smallBtn}>
                    Apagar
                  </button>
                </>
              )}
              {signedIn && !topic.mine && !topic.deleted && reportButton("topic", topic.id)}
            </div>
          </div>
          {topic.hidden && <p className={`${notice} mt-3`}>Em revisão: seu tópico recebeu denúncias e está escondido até ser revisado.</p>}
          {topic.body && (
            <Spoiler spoiler={topic.spoiler}>
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-zinc-200">{topic.body}</p>
            </Spoiler>
          )}
        </article>
      )}

      {page.solution && (
        <section aria-label="Resposta que resolveu" className={`${box} border-emerald-400/40 bg-emerald-500/[0.06]`}>
          <div className="flex flex-wrap items-center gap-3">
            {solutionBadge}
            <Byline author={page.solution.author} handle={page.solution.authorHandle} image={page.solution.image} createdAt={page.solution.createdAt} edited={page.solution.edited} />
          </div>
          <Spoiler spoiler={page.solution.spoiler}>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-zinc-200">{page.solution.body}</p>
          </Spoiler>
        </section>
      )}

      <h2 className="pt-2 font-display text-lg font-bold text-white">
        {page.replies.length === 0 && !page.hasMore ? "Nenhuma resposta ainda" : topic.replies === 1 ? "1 resposta" : `${topic.replies} respostas`}
      </h2>

      <ol className="space-y-3">
        {page.replies.map((r) => (
          <li key={r.id} id={`resposta-${r.id}`} className="scroll-mt-24">
            {editingReply === r.id ? (
              <ReplyForm
                initial={{ body: r.body, spoiler: r.spoiler }}
                onCancel={() => setEditingReply(null)}
                onSubmit={async (body, spoiler) => {
                  const res = await updateReply(r.id, body, spoiler);
                  if (!res.ok) return res.message;
                  setReplies((list) => list.map((x) => (x.id === r.id ? res.data.reply : x)));
                  setEditingReply(null);
                  return null;
                }}
              />
            ) : (
              <article aria-label={`Resposta de ${r.author}`} className={box}>
                <div className="flex flex-wrap items-center gap-3">
                  <Byline author={r.author} handle={r.authorHandle} image={r.image} createdAt={r.createdAt} edited={r.edited} />
                  {r.solution && solutionBadge}
                  <div className="ml-auto flex flex-wrap gap-2">
                    {canMark && !r.hidden &&
                      (r.solution ? (
                        <button type="button" onClick={() => void setSolution(null)} className={smallBtn}>
                          Desmarcar
                        </button>
                      ) : (
                        <button type="button" onClick={() => void setSolution(r)} className={`${smallBtn} border-emerald-400/40 text-emerald-100`}>
                          Marcar como solução
                        </button>
                      ))}
                    {r.mine && page.enabled && (
                      <>
                        <button type="button" onClick={() => setEditingReply(r.id)} className={smallBtn}>
                          Editar
                        </button>
                        <button type="button" onClick={() => void removeReply(r.id)} className={smallBtn}>
                          Apagar
                        </button>
                      </>
                    )}
                    {signedIn && !r.mine && reportButton("reply", r.id)}
                  </div>
                </div>
                {r.hidden && <p className={`${notice} mt-3`}>Em revisão: sua resposta recebeu denúncias e está escondida até ser revisada.</p>}
                <Spoiler spoiler={r.spoiler}>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-zinc-200">{r.body}</p>
                </Spoiler>
                {!r.hidden && (
                  <div className="mt-3">
                    <HelpfulButton kind="reply" id={r.id} count={r.helpful} voted={r.votedByMe} canVote={signedIn && !r.mine} />
                  </div>
                )}
              </article>
            )}
          </li>
        ))}
      </ol>

      {page.hasMore && (
        <button type="button" onClick={() => void more()} disabled={loadingMore} className="rounded-full border border-white/15 px-5 py-2 text-sm font-semibold text-zinc-100 hover:bg-white/10 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-300">
          Ver mais respostas
        </button>
      )}

      {closed ? (
        <p className="text-sm text-zinc-400">Este tópico não aceita respostas.</p>
      ) : page.enabled && signedIn ? (
        <ReplyForm
          onSubmit={async (body, spoiler) => {
            const res = await createReply(topic.id, body, spoiler);
            if (!res.ok) return res.message;
            setReplies((list) => [...list, res.data.reply]);
            update((p) => ({ ...p, topic: { ...p.topic, replies: p.topic.replies + 1 } }));
            return null;
          }}
        />
      ) : page.enabled && conta.status === "anon" ? (
        <SignInPrompt providers={conta.providers} />
      ) : null}
    </div>
  );
}
