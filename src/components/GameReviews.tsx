"use client";

import { useEffect, useState, type FormEvent } from "react";
import { signInWith } from "@/lib/browser/authClient";
import { deleteMyReview, fetchReviews, reportReview, saveReview, type Review, type ReviewsPage } from "@/lib/browser/avaliacoes";
import { setReviewSummary } from "@/lib/browser/avaliacoesResumo";
import { useConta } from "@/lib/browser/conta";
import { useListItem } from "@/lib/browser/lista";
import type { GameSummary } from "@/lib/catalog/types";
import { PROVIDER_LABEL } from "@/lib/conta/config";
import { AuthorName } from "./AuthorName";
import { Avatar } from "./Avatar";
import { HelpfulButton } from "./HelpfulButton";
import { ProviderIcon } from "./ProviderIcon";
import { StarsInput, StarsView } from "./Stars";

const MAX = 1000;
const date = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const box = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";
const smallBtn = "rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300";

function ReviewCard({ review, label, actions, notice, canVote = false }: { review: Review; label: string; actions?: React.ReactNode; notice?: string; canVote?: boolean }) {
  return (
    <article aria-label={label} className={box}>
      <header className="flex flex-wrap items-center gap-3">
        <Avatar name={review.author} image={review.image} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">
            <AuthorName name={review.author} handle={review.authorHandle} />
          </p>
          <p className="flex items-center gap-2 text-xs text-zinc-500">
            <StarsView value={review.stars} />
            <span>{date(review.createdAt)}</span>
          </p>
        </div>
        {actions && <div className="ml-auto flex gap-2">{actions}</div>}
      </header>
      {notice && <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-100">{notice}</p>}
      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-zinc-200">{review.body}</p>
      {!review.hidden && (
        <div className="mt-3">
          <HelpfulButton kind="review" id={review.id} count={review.helpful ?? 0} voted={review.votedByMe ?? false} canVote={canVote && !review.mine} />
        </div>
      )}
    </article>
  );
}

function ReviewForm({ initial, onSubmit, onCancel }: { initial: Review | null; onSubmit: (stars: number, body: string) => Promise<string | null>; onCancel?: () => void }) {
  const [stars, setStars] = useState(initial?.stars ?? 0);
  const [body, setBody] = useState(initial?.body ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!stars) return setError("Escolha de 1 a 5 estrelas.");
    setBusy(true);
    setError(null);
    const problem = await onSubmit(stars, body);
    setBusy(false);
    if (problem) setError(problem);
  };

  return (
    <form onSubmit={submit} className={`${box} space-y-4`}>
      <div>
        <p className="mb-2 text-sm font-semibold text-white">Sua nota</p>
        <StarsInput value={stars} onChange={setStars} />
      </div>
      <div>
        <label htmlFor="review-body" className="mb-2 block text-sm font-semibold text-white">
          Por que essa nota?
        </label>
        <textarea
          id="review-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={MAX}
          rows={5}
          className="w-full rounded-xl border border-white/10 bg-zinc-900/80 p-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-cyan-400/60 focus:outline-none"
          placeholder="Conte o que achou: história, jogabilidade, duração…"
        />
        <p className="mt-1 text-right text-xs text-zinc-500">
          {Array.from(body).length}/{MAX}
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={busy}
          className="bg-brand-gradient rounded-full px-5 py-2 text-sm font-bold text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          {busy ? "Verificando…" : initial ? "Salvar" : "Publicar avaliação"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-full border border-white/15 px-4 py-2 text-sm text-zinc-200 hover:bg-white/10">
            Cancelar
          </button>
        )}
      </div>
      <p className="text-xs text-zinc-500">Avaliações passam por uma verificação automática de conteúdo antes de aparecer.</p>
    </form>
  );
}

/** "Avaliações da comunidade" na página do jogo: média, lista e a sua (só quem zerou avalia). */
export function GameReviews({ slug, game }: { slug: string; game: GameSummary }) {
  const conta = useConta();
  const listItem = useListItem(slug);
  const [data, setData] = useState<ReviewsPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [reported, setReported] = useState<Set<number>>(new Set());
  const [loadingMore, setLoadingMore] = useState(false);
  const signedIn = conta.status === "user";

  useEffect(() => {
    if (conta.status === "loading") return;
    let alive = true;
    fetchReviews(slug)
      .then((page) => alive && (setData(page), setFailed(false)))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [slug, conta.status]);

  useEffect(() => {
    if (data) setReviewSummary(slug, { average: data.average, count: data.count });
  }, [slug, data]);

  if (conta.status === "off" || conta.status === "loading") return null;
  if (failed) return null;
  if (!data) {
    return <div role="status" aria-label="Carregando avaliações" className="mt-12 h-40 animate-pulse rounded-2xl bg-zinc-800/60 motion-reduce:animate-none" />;
  }

  const me = signedIn ? data.me : null;
  const myReview = me?.review ?? null;
  const canReview = Boolean(me && (me.canReview || listItem?.status === "zerei"));
  const others = data.reviews.filter((r) => !r.mine);
  const setMine = (review: Review | null) => {
    setData((d) => (d ? { ...d, me: { ...(d.me ?? { canReview: true }), canReview: true, review } } : d));
    fetchReviews(slug)
      .then((page) => setData((d) => (d ? { ...page, me: d.me } : page)))
      .catch(() => {});
  };

  const submit = async (stars: number, body: string) => {
    const res = await saveReview({ jogo: slug, gameName: game.name, stars, body });
    if (!res.ok) return res.message;
    setMine(res.review);
    setEditing(false);
    return null;
  };
  const remove = async () => {
    if (!window.confirm("Apagar sua avaliação deste jogo?")) return;
    if (await deleteMyReview(slug)) setMine(null);
  };
  const report = async (id: number) => {
    if (await reportReview(id)) setReported((s) => new Set(s).add(id));
  };
  const more = async () => {
    if (!data.next) return;
    setLoadingMore(true);
    try {
      const page = await fetchReviews(slug, data.next);
      setData((d) => (d ? { ...d, reviews: [...d.reviews, ...page.reviews], next: page.next } : d));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <section id="avaliacoes" className="mt-12 scroll-mt-24" aria-labelledby="avaliacoes-titulo">
      <h2 id="avaliacoes-titulo" className="mb-4 flex items-center gap-3 font-display text-lg font-bold text-white sm:text-xl">
        <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
        Avaliações da comunidade
      </h2>

      {data.count > 0 && data.average !== null ? (
        <div className="mb-5 flex items-center gap-3">
          <span className="font-display text-3xl font-bold text-white">{data.average.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
          <StarsView value={data.average} size="h-5 w-5" />
          <span className="text-sm text-zinc-400">
            {data.count} {data.count === 1 ? "avaliação" : "avaliações"}
          </span>
        </div>
      ) : (
        <p className="mb-5 text-sm text-zinc-400">Ninguém avaliou ainda.</p>
      )}

      <div className="space-y-4">
        {data.enabled && conta.status === "anon" && (
          <div className={`${box} flex flex-wrap items-center gap-3`}>
            <p className="text-sm text-zinc-300">Entre para avaliar.</p>
            {conta.providers.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => void signInWith(p)}
                className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-semibold text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                <ProviderIcon provider={p} />
                Entrar com {PROVIDER_LABEL[p]}
              </button>
            ))}
          </div>
        )}

        {myReview && !editing && (
          <ReviewCard
            review={myReview}
            label="Sua avaliação"
            notice={myReview.hidden ? "Em revisão: sua avaliação recebeu denúncias e está escondida até ser revisada." : undefined}
            actions={
              data.enabled ? (
                <>
                  <button type="button" onClick={() => setEditing(true)} className={smallBtn}>
                    Editar
                  </button>
                  <button type="button" onClick={() => void remove()} className={smallBtn}>
                    Apagar
                  </button>
                </>
              ) : undefined
            }
          />
        )}

        {data.enabled && me && (!myReview || editing) &&
          (canReview || myReview ? (
            <ReviewForm key={myReview?.id ?? "nova"} initial={editing ? myReview : null} onSubmit={submit} onCancel={editing ? () => setEditing(false) : undefined} />
          ) : (
            <p className={`${box} text-sm text-zinc-300`}>Marque o jogo como Zerei na sua lista para avaliar.</p>
          ))}

        {others.map((r) => (
          <ReviewCard
            key={r.id}
            review={r}
            label={`Avaliação de ${r.author}`}
            canVote={signedIn}
            actions={
              signedIn ? (
                reported.has(r.id) ? (
                  <span className="text-xs text-zinc-500">Denunciado</span>
                ) : (
                  <button type="button" onClick={() => void report(r.id)} className={smallBtn}>
                    Denunciar
                  </button>
                )
              ) : undefined
            }
          />
        ))}
      </div>

      {data.next && (
        <button
          type="button"
          onClick={() => void more()}
          disabled={loadingMore}
          className="mt-4 rounded-full border border-white/15 px-5 py-2 text-sm font-semibold text-zinc-100 hover:bg-white/10 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          Ver mais avaliações
        </button>
      )}
    </section>
  );
}
