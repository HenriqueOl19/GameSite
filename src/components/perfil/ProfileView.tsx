"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchProfile, type ProfileResult } from "@/lib/browser/comunidade";
import { timeAgo } from "@/lib/browser/tempo";
import { FORUM_TAG_LABEL } from "@/lib/forum/tags";
import { Avatar } from "../Avatar";
import { StarsView } from "../Stars";
import { badge } from "../forum/TopicRow";

const box = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";
const since = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { month: "short", year: "numeric", timeZone: "America/Sao_Paulo" });
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

type Tab = "reviews" | "topics";

/** Perfil público: cabeçalho, lista (se a pessoa ligou) e abas Avaliações/Tópicos. Carrega no navegador. */
export function ProfileView({ handle }: { handle: string }) {
  const router = useRouter();
  const [state, setState] = useState<ProfileResult | { status: "loading" }>({ status: "loading" });
  const [tab, setTab] = useState<Tab>("reviews");

  useEffect(() => {
    let alive = true;
    fetchProfile(handle).then((r) => {
      if (!alive) return;
      setState(r);
      // A parte do nome no endereço é enfeite: se a pessoa mudou de nome, leva ao endereço atual.
      if (r.status === "ok" && r.profile.handle !== handle) router.replace(`/u/${r.profile.handle}`);
    });
    return () => {
      alive = false;
    };
  }, [handle, router]);

  if (state.status === "loading") return <div role="status" aria-label="Carregando perfil" className="h-48 animate-pulse rounded-2xl bg-zinc-800/60 motion-reduce:animate-none" />;
  if (state.status === "missing" || state.status === "off") return <p className={`${box} text-zinc-300`}>Perfil não encontrado</p>;
  if (state.status === "error") return <p role="alert" className="text-rose-300">Não foi possível carregar o perfil agora.</p>;

  const p = state.profile;
  const empty = p.reviews.length === 0 && p.topics.length === 0;
  const tabBtn = (id: Tab, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`rounded-full px-4 py-1.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300 ${tab === id ? "bg-white/15 text-white" : "text-zinc-400 hover:text-white"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6">
      <header className={`${box} flex flex-wrap items-center gap-4`}>
        <Avatar name={p.name} image={p.image} size="h-16 w-16" />
        <div>
          <h1 className="font-display text-2xl font-bold text-white">{p.name}</h1>
          <p className="text-sm text-zinc-400">Membro desde {since(p.memberSince)}</p>
        </div>
      </header>

      {p.list && (
        <section aria-labelledby="perfil-lista" className={box}>
          <h2 id="perfil-lista" className="font-display text-lg font-bold text-white">Lista de jogos</h2>
          <p className="mt-1 text-sm text-zinc-300">
            {`${plural(p.list.counts.zerei, "zerado", "zerados")} · ${p.list.counts.jogando} jogando · ${plural(p.list.counts.desejo, "desejo", "desejos")} · ${p.list.counts.quero} quero jogar`}
          </p>
          {p.list.finished.length > 0 && (
            <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6">
              {p.list.finished.map((g) => (
                <li key={g.slug}>
                  <Link href={`/jogo/${g.slug}`} aria-label={g.name} className="group block focus-visible:outline-2 focus-visible:outline-cyan-300">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-zinc-800">
                      {g.coverUrl && <Image src={g.coverUrl} alt="" fill sizes="120px" className="object-cover transition-transform group-hover:scale-105" />}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-zinc-300" aria-hidden="true">{g.name}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {empty ? (
        <p className="text-sm text-zinc-400">Ainda não participou da comunidade.</p>
      ) : (
        <section aria-label="Participação na comunidade">
          <div role="tablist" aria-label="Participação" className="flex gap-2">
            {tabBtn("reviews", `Avaliações (${p.reviews.length})`)}
            {tabBtn("topics", `Tópicos (${p.topics.length})`)}
          </div>
          <ul role="tabpanel" className="mt-4 space-y-3">
            {tab === "reviews"
              ? p.reviews.map((r) => (
                  <li key={r.id} className={box}>
                    <div className="flex flex-wrap items-center gap-3">
                      <Link href={`/jogo/${r.slug}`} className="font-semibold text-white hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
                        {r.gameName}
                      </Link>
                      <StarsView value={r.stars} />
                      <span className="text-xs text-zinc-500">{timeAgo(r.createdAt)}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-zinc-200">{r.body}</p>
                    {r.helpful > 0 && <p className="mt-2 text-xs text-zinc-500">👍 {plural(r.helpful, "pessoa achou útil", "pessoas acharam útil")}</p>}
                  </li>
                ))
              : p.topics.map((t) => (
                  <li key={t.id} className={box}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`${badge} bg-violet-500/20 text-violet-100`}>{FORUM_TAG_LABEL[t.tag]}</span>
                      {t.solved && <span className={`${badge} bg-emerald-500/20 text-emerald-100`}>Resolvido</span>}
                      <span className="text-xs text-zinc-500">{t.gameName}</span>
                    </div>
                    <Link href={`/jogo/${t.slug}/forum/${t.id}`} className="mt-2 block font-semibold text-white hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
                      {t.title}
                    </Link>
                    <p className="mt-1 text-xs text-zinc-500">
                      {plural(t.replies, "resposta", "respostas")} · {timeAgo(t.createdAt)}
                    </p>
                  </li>
                ))}
          </ul>
        </section>
      )}
    </div>
  );
}
