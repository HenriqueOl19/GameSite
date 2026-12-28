"use client";

import { MyTaste } from "./MyTaste";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { FollowButton } from "./FollowButton";
import { fetchProfile, type Profile, type ProfileResult } from "@/lib/browser/comunidade";
import { useConta } from "@/lib/browser/conta";
import { timeAgo } from "@/lib/browser/tempo";
import { profileBadges } from "@/lib/comunidade/conquistas";
import { FORUM_TAG_LABEL } from "@/lib/forum/tags";
import { Avatar } from "../Avatar";
import { ShareButton } from "../ShareButton";
import { StarsView } from "../Stars";
import { Spoiler } from "../forum/Spoiler";
import { badge } from "../forum/TopicRow";
import { ProfileLists } from "../listas/ProfileLists";

const card = "panel p-5";
const sectionTitle = "font-menu text-lg font-semibold text-white";
const since = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { month: "short", year: "numeric", timeZone: "America/Sao_Paulo" });
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const decimal = (n: number) => n.toFixed(1).replace(".", ",");

type Tab = "reviews" | "topics" | "replies";

/** Quantas capas cabem na faixa do topo; com poucas capas, elas se repetem até preencher. */
const SHELF_SLOTS = 14;

/** Capas dos jogos da pessoa (avaliados e, se a lista estiver à mostra, zerados), sem repetir. */
function shelfCovers(p: Profile): string[] {
  const urls = [...p.reviews.map((r) => r.coverUrl), ...(p.list?.finished.map((g) => g.coverUrl) ?? [])].filter((u): u is string => Boolean(u));
  return [...new Set(urls)].slice(0, 10);
}

/** Topo: estante de capas inclinada atrás da foto e do nome. Sem capas, só o brilho nas cores do logo. */
/** Os jogos marcados como Jogando (só com a lista à mostra). */
function PlayingNow({ games }: { games: NonNullable<Profile["list"]>["playing"] }) {
  return (
    <section aria-label="Jogando agora" className="mt-4 flex flex-wrap items-center gap-2">
      <span className="mr-1 flex items-center gap-2 text-xs font-semibold text-emerald-200">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400 motion-safe:animate-pulse" />
        Jogando agora
      </span>
      <ul className="flex flex-wrap gap-2">
        {games.map((g) => (
          <li key={g.slug}>
            <Link
              href={`/jogo/${g.slug}`}
              className="flex items-center gap-2 pixel-corners border border-white/15 bg-zinc-950/70 py-1 pl-1 pr-3 text-sm font-medium text-white backdrop-blur hover:border-white/30 hover:bg-zinc-900"
            >
              <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full bg-zinc-800">
                {g.coverUrl && <Image src={g.coverUrl} alt="" fill sizes="28px" className="object-cover" />}
              </span>
              {g.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Hero({ p, mine }: { p: Profile; mine: boolean }) {
  const covers = shelfCovers(p);
  return (
    <header className="relative overflow-hidden rounded-sm border border-white/10 bg-zinc-950">
      <div aria-hidden="true" className="absolute inset-0">
        {covers.length > 0 ? (
          <div className="absolute -left-10 -top-16 flex w-[140%] -rotate-6 gap-3 opacity-45">
            {Array.from({ length: SHELF_SLOTS }, (_, i) => covers[i % covers.length]).map((url, i) => (
              <div key={i} className="relative aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-xl sm:w-36">
                <Image src={url} alt="" fill sizes="144px" loading={i < 8 ? "eager" : "lazy"} className="object-cover" />
              </div>
            ))}
          </div>
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(600px_260px_at_15%_0%,rgba(255,179,71,.22),transparent),radial-gradient(500px_260px_at_100%_100%,rgba(255,111,145,.18),transparent)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-zinc-950/10" />
      </div>
      <div className="relative flex min-h-60 flex-wrap items-end gap-5 px-6 pb-6 pt-28 sm:px-8">
        <div className="rounded-full bg-cyan-400 p-[3px] shadow-xl shadow-black/50">
          <div className="rounded-full bg-zinc-950 p-[3px]">
            <Avatar name={p.name} image={p.image} size="h-20 w-20 sm:h-24 sm:w-24" />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl">{p.name}</h1>
          <p className="mt-1 text-sm text-zinc-300">Membro desde {since(p.memberSince)}</p>
          <div className="mt-3 flex flex-wrap items-start gap-3">
            <FollowButton handle={p.handle} mine={mine} />
            {!mine && p.list && (
              <Link
                href={`/u/${p.handle}/comparar`}
                className="pixel-corners border border-white/20 bg-zinc-950/60 px-4 py-2 text-sm font-semibold text-white backdrop-blur hover:border-white/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
              >
                Comparar listas
              </Link>
            )}
          </div>
          {(p.list?.playing?.length ?? 0) > 0 && <PlayingNow games={p.list!.playing} />}
        </div>
        <ShareButton title={`Perfil de ${p.name} no SavePoint`} label="Compartilhar perfil" />
      </div>
    </header>
  );
}

function Stats({ p }: { p: Profile }) {
  const s = p.stats;
  const items: { label: string; value: ReactNode }[] = [
    { label: "Avaliações", value: s.reviews },
    {
      label: "Nota média",
      value:
        s.averageStars === null ? (
          "—"
        ) : (
          <>
            <span aria-hidden="true" className="mr-1 text-amber-300">★</span>
            <span>{decimal(s.averageStars)}</span>
          </>
        ),
    },
    { label: "Tópicos", value: s.topics },
    { label: "Respostas", value: s.replies },
    { label: "Votos úteis", value: s.helpfulReceived },
    { label: "Soluções", value: s.solutions },
  ];
  return (
    <ul aria-label="Números" className="grid grid-cols-3 divide-white/10 overflow-hidden panel sm:grid-cols-6 sm:divide-x">
      {items.map((i) => (
        <li key={i.label} className="px-4 py-4 text-center">
          <p className="font-display text-2xl font-bold tabular-nums text-white">{i.value}</p>
          <p className="mt-0.5 text-xs text-zinc-400">{i.label}</p>
        </li>
      ))}
    </ul>
  );
}

function Badges({ p }: { p: Profile }) {
  const badges = profileBadges(p.stats, p.list ? p.list.counts.zerei : null);
  const earned = badges.filter((b) => b.earned).length;
  return (
    <section aria-labelledby="perfil-conquistas">
      <div className="flex items-baseline gap-3">
        <h2 id="perfil-conquistas" className={sectionTitle}>Conquistas</h2>
        <p className="text-sm text-zinc-400">{earned} de {badges.length}</p>
      </div>
      <ul aria-label="Conquistas" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {badges.map((b) => (
          <li
            key={b.id}
            data-earned={b.earned}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${
              b.earned ? "border border-violet-400/40 bg-zinc-900/80" : "border border-dashed border-white/15 opacity-70"
            }`}
          >
            <span aria-hidden="true" className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-base ${b.earned ? "bg-white/10 text-white" : "bg-white/5 text-zinc-500 grayscale"}`}>
              {b.icon}
            </span>
            <span className="min-w-0">
              <span className={`block text-sm font-semibold ${b.earned ? "text-white" : "text-zinc-300"}`}>{b.label}</span>
              {b.earned ? <span className="sr-only">(conquistada)</span> : <span className="block text-xs text-zinc-500">{b.hint}</span>}
            </span>
          </li>
        ))}
      </ul>
      {p.goal && (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <p className="text-sm font-semibold text-white">
            Meta de {p.goal.year}: {p.goal.done} de {p.goal.target} zerados
          </p>
          <div aria-hidden="true" className="mt-2 h-1.5 rounded-full bg-white/5">
            <div className="bg-brand-gradient h-full rounded-full" style={{ width: `${Math.min(100, (p.goal.done / p.goal.target) * 100)}%` }} />
          </div>
        </div>
      )}
      {p.gameBadges && p.gameBadges.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-semibold text-zinc-300">Selos de jogo</h3>
          <ul aria-label="Selos de jogo" className="mt-2 flex flex-wrap gap-2">
            {p.gameBadges.map((b) => (
              <li key={b.id} title={b.hint} className="flex items-center gap-2 pixel-corners border border-violet-400/40 bg-zinc-900/80 py-1 pl-1.5 pr-3 text-sm text-white">
                <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-full bg-white/10">
                  {b.icon}
                </span>
                {b.label}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function ListPanel({ list }: { list: NonNullable<Profile["list"]> }) {
  const counts = [
    { label: "Zerados", value: list.counts.zerei },
    { label: "Jogando", value: list.counts.jogando },
    // Só com algum pausado (perfis antigos nem trazem a contagem).
    ...(list.counts.pausado ? [{ label: "Pausados", value: list.counts.pausado }] : []),
    // Comprados (quero) e os que faltam comprar (desejo) são um Quero jogar só.
    { label: "Quero jogar", value: list.counts.quero + list.counts.desejo },
  ];
  return (
    <section aria-labelledby="perfil-lista" className={card}>
      <h2 id="perfil-lista" className={sectionTitle}>Lista de jogos</h2>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        {counts.map((c) => (
          <div key={c.label} className="rounded-xl bg-white/[0.04] px-3 py-2">
            <dt className="text-xs text-zinc-400">{c.label}</dt>
            <dd className="font-display text-xl font-bold tabular-nums text-white">{c.value}</dd>
          </div>
        ))}
      </dl>
      {list.genres.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-semibold text-zinc-200">Gêneros favoritos</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {list.genres.map((g) => (
              <li key={g.name} className="pixel-corners border border-cyan-300/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-100">
                {g.name}
              </li>
            ))}
          </ul>
        </>
      )}
      {list.finished.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-semibold text-zinc-200">Zerou</h3>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {list.finished.slice(0, 12).map((g) => (
              <li key={g.slug}>
                <Link href={`/jogo/${g.slug}`} aria-label={g.name} title={g.name} className="group block overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-cyan-300">
                  <div className="relative aspect-[3/4] bg-zinc-800">
                    {g.coverUrl ? (
                      <Image src={g.coverUrl} alt="" fill sizes="96px" className="object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none" />
                    ) : (
                      <span aria-hidden="true" className="absolute inset-0 grid place-items-center p-1 text-center text-[10px] text-zinc-400">{g.name}</span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Cover({ url }: { url: string | null }) {
  return (
    <div className="relative aspect-[3/4] w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-800 sm:w-16">
      {url && <Image src={url} alt="" fill sizes="64px" className="object-cover" />}
    </div>
  );
}

function Activity({ p }: { p: Profile }) {
  const [tab, setTab] = useState<Tab>(p.reviews.length ? "reviews" : p.topics.length ? "topics" : "replies");
  const tabs: { id: Tab; label: string }[] = [
    { id: "reviews", label: `Avaliações (${p.reviews.length})` },
    { id: "topics", label: `Tópicos (${p.topics.length})` },
    { id: "replies", label: `Respostas (${p.replies.length})` },
  ];
  return (
    <section aria-label="Participação na comunidade">
      <div role="tablist" aria-label="Participação" className="flex gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/[0.03] p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300 ${
              tab === t.id ? "bg-cyan-400/50 text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <ul role="tabpanel" className="mt-4 space-y-3">
        {tab === "reviews" &&
          (p.reviews.length === 0 ? <Empty>Nenhuma avaliação ainda.</Empty> : p.reviews.map((r) => (
            <li key={r.id} className={`${card} flex gap-4`}>
              <Cover url={r.coverUrl} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Link href={`/jogo/${r.slug}`} className="font-semibold text-white hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
                    {r.gameName}
                  </Link>
                  <StarsView value={r.stars} />
                  <span className="text-xs text-zinc-500">{timeAgo(r.createdAt)}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-zinc-200">{r.body}</p>
                {r.helpful > 0 && <p className="mt-2 text-xs text-zinc-500">👍 {plural(r.helpful, "pessoa achou útil", "pessoas acharam útil")}</p>}
              </div>
            </li>
          )))}
        {tab === "topics" &&
          (p.topics.length === 0 ? <Empty>Nenhum tópico ainda.</Empty> : p.topics.map((t) => (
            <li key={t.id} className={card}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`${badge} bg-violet-500/20 text-violet-100`}>{FORUM_TAG_LABEL[t.tag]}</span>
                {t.solved && <span className={`${badge} bg-emerald-500/20 text-emerald-100`}>Resolvido</span>}
                <span className="text-xs text-zinc-500">{t.gameName}</span>
              </div>
              <Link href={`/jogo/${t.slug}/forum/${t.id}`} className="mt-2 block font-semibold text-white hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
                {t.title}
              </Link>
              <p className="mt-1 text-xs text-zinc-500">
                {plural(t.replies, "resposta", "respostas")}, {timeAgo(t.createdAt)}
              </p>
            </li>
          )))}
        {tab === "replies" &&
          (p.replies.length === 0 ? <Empty>Nenhuma resposta ainda.</Empty> : p.replies.map((r) => (
            <li key={r.id} className={`${card} ${r.solution ? "border-emerald-400/30" : ""}`}>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                {r.solution && <span className={`${badge} bg-emerald-500/20 text-emerald-100`}>✓ Resolveu</span>}
                <span>{r.gameName}</span>
                <span>{timeAgo(r.createdAt)}</span>
              </div>
              <p className="mt-2 text-sm text-zinc-400">
                Em{" "}
                <Link href={`/jogo/${r.slug}/forum/${r.topicId}`} className="font-semibold text-white hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
                  {r.topicTitle}
                </Link>
              </p>
              <Spoiler spoiler={r.spoiler}>
                <p className="mt-2 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-zinc-200">{r.body}</p>
              </Spoiler>
              {r.helpful > 0 && <p className="mt-2 text-xs text-zinc-500">👍 {plural(r.helpful, "pessoa achou útil", "pessoas acharam útil")}</p>}
            </li>
          )))}
      </ul>
    </section>
  );
}

const Empty = ({ children }: { children: ReactNode }) => <li className="py-6 text-center text-sm text-zinc-400">{children}</li>;

/** Perfil público: topo com estante de capas, números, conquistas, participação e (se ligada) a lista. Carrega no navegador. */
export function ProfileView({ handle }: { handle: string }) {
  const router = useRouter();
  const conta = useConta();
  const [state, setState] = useState<ProfileResult | { status: "loading" }>({ status: "loading" });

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

  if (state.status === "loading") return <div role="status" aria-label="Carregando perfil" className="h-60 animate-pulse rounded-sm bg-zinc-800/60 motion-reduce:animate-none" />;
  if (state.status === "missing" || state.status === "off") return <p className={`${card} text-zinc-300`}>Perfil não encontrado</p>;
  if (state.status === "error") return <p role="alert" className="text-rose-300">Não foi possível carregar o perfil agora.</p>;

  const p = state.profile;
  const mine = conta.status === "user" && conta.user.handle === p.handle;
  const empty = p.reviews.length === 0 && p.topics.length === 0 && p.replies.length === 0;
  const aside = p.list ? (
    <ListPanel list={p.list} />
  ) : mine ? (
    <p className={`${card} text-sm text-zinc-300`}>
      Sua lista está escondida dos visitantes.{" "}
      <Link href="/conta" className="font-semibold text-cyan-200 underline hover:text-white">Mostrar minha lista</Link>
    </p>
  ) : null;

  return (
    <div className="space-y-6">
      <Hero p={p} mine={mine} />
      <Stats p={p} />
      <Badges p={p} />
      {mine && <MyTaste handle={p.handle} />}
      <div className={aside ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]" : ""}>
        <div>{empty ? <p className={`${card} text-sm text-zinc-400`}>Ainda não participou da comunidade.</p> : <Activity p={p} />}</div>
        {aside && <aside className="space-y-4 lg:order-last">{aside}</aside>}
      </div>
      <ProfileLists handle={p.handle} />
    </div>
  );
}
