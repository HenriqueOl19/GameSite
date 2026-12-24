"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { useConta } from "@/lib/browser/conta";
import type { CompareGame, CompareResult } from "@/lib/pessoas/comparar";
import type { Person } from "@/lib/pessoas/dados";
import { useSignIn } from "../clube/useMyClub";
import { Avatar } from "../Avatar";
import { StarsView } from "../Stars";

type Problem = "hidden" | "self" | "missing" | "error";
type State = { status: "loading" } | { status: Problem; problem: true } | { status: "ok"; person: Person; result: CompareResult };

const card = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";
const button =
  "bg-brand-gradient mt-4 rounded-full px-5 py-2.5 text-sm font-bold text-zinc-950 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

function Cover({ url, size }: { url: string | null; size: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-lg bg-zinc-800 ${size}`}>
      {url && <Image src={url} alt="" fill sizes="96px" className="object-cover" />}
    </span>
  );
}

function Group({ title, hint, games }: { title: string; hint: string; games: CompareGame[] }) {
  const id = useId();
  if (games.length === 0) return null;
  return (
    <section aria-labelledby={id} className={card}>
      <h2 id={id} className="font-display text-base font-bold text-white">
        {title}
      </h2>
      <p className="mt-1 text-sm text-zinc-400">{hint}</p>
      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {games.map((g) => (
          <li key={g.slug}>
            <Link href={`/jogo/${g.slug}`} className="group block">
              <span className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-zinc-800 ring-1 ring-white/10 transition group-hover:ring-cyan-300/60">
                {g.coverUrl && <Image src={g.coverUrl} alt="" fill sizes="(min-width: 1024px) 140px, 30vw" className="object-cover" />}
              </span>
              <span className="mt-1.5 line-clamp-2 block text-xs font-medium text-zinc-200 group-hover:text-white">{g.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Ratings({ person, ratings }: { person: Person; ratings: CompareResult["ratings"] }) {
  if (ratings.length === 0) return null;
  return (
    <section aria-labelledby="comparar-notas" className={card}>
      <h2 id="comparar-notas" className="font-display text-base font-bold text-white">
        Notas dos dois
      </h2>
      <ul className="mt-3 divide-y divide-white/10">
        {ratings.map((r) => (
          <li key={r.slug} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
            <Link href={`/jogo/${r.slug}`} className="flex min-w-48 flex-1 items-center gap-3 text-sm font-semibold text-white hover:text-cyan-200">
              <Cover url={r.coverUrl} size="h-12 w-9" />
              {r.name}
            </Link>
            <span className="flex items-center gap-2 text-xs text-zinc-400">
              Você <StarsView value={r.mine} who="Você" />
            </span>
            <span className="flex items-center gap-2 text-xs text-zinc-400">
              {person.name} <StarsView value={r.theirs} who={person.name} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const STATUS_BY_CODE: Record<number, Problem> = { 403: "hidden", 400: "self", 404: "missing" };

/** Minha lista lado a lado com a de outra pessoa. */
export function CompareLists({ handle }: { handle: string }) {
  const conta = useConta();
  const signIn = useSignIn();
  const signedIn = conta.status === "user";
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    fetch(`/api/pessoas/comparar?u=${encodeURIComponent(handle)}`, { cache: "no-store" })
      .then(async (r) => {
        if (!alive) return;
        if (!r.ok) return setState({ status: STATUS_BY_CODE[r.status] ?? "error", problem: true });
        const body = (await r.json()) as { person: Person; result: CompareResult };
        if (alive) setState({ status: "ok", ...body });
      })
      .catch(() => alive && setState({ status: "error", problem: true }));
    return () => {
      alive = false;
    };
  }, [handle, signedIn]);

  if (conta.status === "anon") {
    return (
      <div className={`${card} max-w-xl`}>
        <p className="text-zinc-300">Entre na sua conta para comparar a sua lista com a dessa pessoa.</p>
        <button type="button" onClick={signIn} className={button}>
          Entrar para comparar
        </button>
      </div>
    );
  }
  if (!signedIn || state.status === "loading") {
    return <div role="status" aria-label="Comparando listas" className="h-60 animate-pulse rounded-2xl bg-zinc-800/60 motion-reduce:animate-none" />;
  }
  if (state.status === "hidden") return <p className={`${card} max-w-xl text-zinc-300`}>Essa pessoa não mostra a lista no perfil, então não dá para comparar.</p>;
  if (state.status === "missing") return <p className={`${card} max-w-xl text-zinc-300`}>Perfil não encontrado.</p>;
  if (state.status === "self") {
    return (
      <div className={`${card} max-w-xl`}>
        <p className="text-zinc-300">Esse é o seu perfil. Abra o perfil de outra pessoa para comparar.</p>
        <Link href="/minha-lista" className="mt-3 inline-block text-sm font-semibold text-cyan-200 underline hover:text-white">
          Ver a minha lista
        </Link>
      </div>
    );
  }
  if (state.status !== "ok") {
    return (
      <p role="alert" className="text-rose-300">
        Não foi possível comparar agora. Tente de novo.
      </p>
    );
  }

  const { person, result } = state;
  const you = conta.status === "user" ? conta.user : null;
  return (
    <div className="space-y-6">
      <header className={`${card} flex flex-wrap items-center gap-5`}>
        <div className="flex -space-x-3">
          <span className="rounded-full ring-4 ring-zinc-950">
            <Avatar name={you?.name ?? "Você"} image={you?.image ?? null} size="h-14 w-14" />
          </span>
          <span className="rounded-full ring-4 ring-zinc-950">
            <Avatar name={person.name} image={person.image} size="h-14 w-14" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Você e {person.name}</h1>
          <p className="mt-1 text-zinc-300">{result.common === 1 ? "1 jogo em comum" : `${result.common} jogos em comum`}</p>
        </div>
        <Link href={`/u/${person.handle}`} className="text-sm font-semibold text-cyan-200 underline hover:text-white">
          Ver o perfil
        </Link>
      </header>
      {result.common === 0 ? (
        <p className={`${card} text-zinc-300`}>Vocês ainda não têm jogos em comum.</p>
      ) : (
        <>
          <Group title={`${person.name} zerou e você quer jogar`} hint="Boa hora para pedir dicas, sem spoiler." games={result.theyFinishedYouWant} />
          <Group title="Jogando ao mesmo tempo" hint="Dá para trocar figurinhas enquanto jogam." games={result.bothPlaying} />
          <Group title="Vocês dois zeraram" hint="Assunto garantido." games={result.bothFinished} />
          <Group title={`Você zerou e ${person.name} quer jogar`} hint="Você pode ajudar aqui." games={result.youFinishedTheyWant} />
          <Ratings person={person} ratings={result.ratings} />
        </>
      )}
    </div>
  );
}
