"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useConta } from "@/lib/browser/conta";
import { timeAgo } from "@/lib/browser/tempo";
import type { FeedItem, Person } from "@/lib/pessoas/dados";
import { useSignIn } from "../clube/useMyClub";
import { Avatar } from "../Avatar";
import { StarsView } from "../Stars";

type Data = { following: Person[]; feed: FeedItem[] };
type State = { status: "loading" } | { status: "error" } | ({ status: "ok" } & Data);

const card = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";
const linkClass = "font-semibold text-white hover:text-cyan-200 hover:underline";
const KIND_ICON: Record<FeedItem["kind"], string> = { zerou: "✓", avaliou: "★", lista: "☰", topico: "💬" };

function Sentence({ item }: { item: FeedItem }) {
  const who = (
    <Link href={`/u/${item.who.handle}`} className={linkClass}>
      {item.who.name}
    </Link>
  );
  const what = (
    <Link href={item.href} className={linkClass}>
      {item.title}
    </Link>
  );
  const parts: Record<FeedItem["kind"], ReactNode> = {
    zerou: <>{who} zerou {what}</>,
    avaliou: <>{who} avaliou {what}</>,
    lista: <>{who} criou a lista {what}</>,
    topico: <>{who} abriu um tópico em {item.gameName}: {what}</>,
  };
  return <p className="text-zinc-300">{parts[item.kind]}</p>;
}

function FeedRow({ item }: { item: FeedItem }) {
  return (
    <li className="flex gap-4 py-4">
      <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-800">
        {item.coverUrl ? (
          <Image src={item.coverUrl} alt="" fill sizes="48px" className="object-cover" />
        ) : (
          <span aria-hidden="true" className="grid h-full place-items-center text-lg text-zinc-500">{KIND_ICON[item.kind]}</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <Sentence item={item} />
        {item.stars !== undefined && (
          <div className="mt-1">
            <StarsView value={item.stars} />
          </div>
        )}
        <p className="mt-1 text-xs text-zinc-500">{timeAgo(item.at)}</p>
      </div>
    </li>
  );
}

function People({ people }: { people: Person[] }) {
  return (
    <aside className={card}>
      <h2 className="font-display text-base font-bold text-white">Quem você segue</h2>
      <ul aria-label="Quem você segue" className="mt-3 space-y-2">
        {people.map((p) => (
          <li key={p.handle}>
            <Link href={`/u/${p.handle}`} className="flex items-center gap-3 rounded-lg p-1.5 text-sm text-zinc-200 hover:bg-white/5 hover:text-white">
              <Avatar name={p.name} image={p.image} />
              <span>{p.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}

/** O que as pessoas que você segue andaram jogando, avaliando e criando nos últimos 30 dias. */
export function FollowingFeed() {
  const conta = useConta();
  const signIn = useSignIn();
  const signedIn = conta.status === "user";
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    fetch("/api/pessoas/seguindo", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const data = (await r.json()) as Data;
        if (alive) setState({ status: "ok", ...data });
      })
      .catch(() => alive && setState({ status: "error" }));
    return () => {
      alive = false;
    };
  }, [signedIn]);

  if (conta.status === "anon") {
    return (
      <div className={`${card} mt-8 max-w-xl`}>
        <p className="text-zinc-300">Entre na sua conta para seguir pessoas e ver aqui o que elas andam jogando.</p>
        <button
          type="button"
          onClick={signIn}
          className="bg-brand-gradient mt-4 rounded-full px-5 py-2.5 text-sm font-bold text-zinc-950 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          Entrar para seguir pessoas
        </button>
      </div>
    );
  }
  if (!signedIn || state.status === "loading") {
    return <div role="status" aria-label="Carregando atividade" className="mt-8 h-60 animate-pulse rounded-2xl bg-zinc-800/60 motion-reduce:animate-none" />;
  }
  if (state.status === "error") {
    return (
      <p role="alert" className="mt-8 text-rose-300">
        Não foi possível carregar a atividade agora.
      </p>
    );
  }
  if (state.following.length === 0) {
    return (
      <div className={`${card} mt-8 max-w-xl`}>
        <p className="text-zinc-300">
          Você ainda não segue ninguém. Abra o perfil de alguém pelas avaliações, pelo fórum ou pelas listas e toque em Seguir.
        </p>
        <Link href="/listas" className="mt-4 inline-block text-sm font-semibold text-cyan-200 underline hover:text-white">
          Ver as listas da comunidade
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section aria-labelledby="atividade-titulo" className={card}>
        <h2 id="atividade-titulo" className="font-display text-base font-bold text-white">
          Atividade recente
        </h2>
        {state.feed.length === 0 ? (
          <p className="py-6 text-sm text-zinc-400">Nada novo nos últimos 30 dias de quem você segue.</p>
        ) : (
          <ul aria-label="Atividade recente" className="divide-y divide-white/10">
            {state.feed.map((item) => (
              <FeedRow key={`${item.kind}:${item.href}:${item.who.handle}:${item.at}`} item={item} />
            ))}
          </ul>
        )}
      </section>
      <People people={state.following} />
    </div>
  );
}
