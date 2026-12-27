"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useConta } from "@/lib/browser/conta";
import { finishOnboarding, skipOnboarding, toggleGostoStyle, toggleLovedGame, useGosto } from "@/lib/browser/gosto";
import { dismissPlatformPrompt, useMyPlatforms } from "@/lib/browser/plataformas";
import { STYLES } from "@/lib/catalog/styles";
import { EMPTY_GOSTO, MAX_AMADOS, ONBOARDING_STYLES, type LovedGame } from "@/lib/perfil/gosto";
import { consolesCookieValue } from "@/lib/plataformas/consoles";
import { SignInPrompt } from "../forum/SignInPrompt";
import { MyPlatformsPicker } from "../plataformas/MyPlatformsPicker";

const STEPS = [
  { title: "Em quais consoles você joga?", hint: "Listas, buscas e sugestões vão mostrar os jogos que saem neles." },
  { title: "Que estilos você curte?", hint: "Marque quantos quiser. Eles puxam as sugestões." },
  { title: "E quais você dispensa?", hint: "Esses estilos aparecem menos nas sugestões." },
  { title: "Jogos que você já amou", hint: `Escolha até ${MAX_AMADOS}. As sugestões procuram jogos parecidos.` },
] as const;

const NAME = new Map(STYLES.map((s) => [s.slug, s.name]));

const styleChip = (on: boolean, tone: "gosta" | "evita") =>
  `pixel-corners border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${
    on
      ? tone === "gosta"
        ? "border-emerald-400/70 bg-emerald-400/15 text-white"
        : "border-rose-400/70 bg-rose-500/15 text-white"
      : "border-white/15 bg-white/5 text-zinc-300 hover:border-white/30 hover:text-white"
  }`;

function StylePicker({ list, exclude, selected }: { list: "gosta" | "evita"; exclude: string[]; selected: string[] }) {
  const [all, setAll] = useState(false);
  const slugs = (all ? STYLES.map((s) => s.slug) : ONBOARDING_STYLES).filter((s) => !exclude.includes(s));
  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {slugs.map((slug) => {
          const on = selected.includes(slug);
          return (
            <li key={slug}>
              <button type="button" aria-pressed={on} onClick={() => toggleGostoStyle(slug, list)} className={styleChip(on, list)}>
                {NAME.get(slug)}
                {on && <span aria-hidden="true">{list === "gosta" ? " ♥" : " ✕"}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {!all && (
        <button type="button" onClick={() => setAll(true)} className="mt-4 text-sm font-semibold text-cyan-300 hover:text-cyan-200">
          Mostrar todos os estilos
        </button>
      )}
    </>
  );
}

function LovedButton({ game, on, full, small }: { game: LovedGame; on: boolean; full: boolean; small?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={!on && full}
      onClick={() => toggleLovedGame(game)}
      className={`group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-40 ${small ? "flex items-center gap-3" : ""}`}
    >
      <span
        className={`pixel-corners relative block shrink-0 overflow-hidden bg-zinc-800 ${small ? "h-14 w-10" : "aspect-[3/4]"} ${
          on ? "ring-2 ring-cyan-300" : ""
        }`}
      >
        {game.coverUrl && <Image src={game.coverUrl} alt="" fill sizes={small ? "40px" : "(max-width: 640px) 30vw, 140px"} className="object-cover" />}
        {on && (
          <span aria-hidden="true" className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-cyan-300 text-sm font-bold text-zinc-950">
            ♥
          </span>
        )}
      </span>
      <span className={`block text-sm ${small ? "" : "mt-1.5 line-clamp-2"} ${on ? "font-semibold text-white" : "text-zinc-300"}`}>{game.name}</span>
    </button>
  );
}

function LovedGamesPicker({ platforms, loved }: { platforms: string; loved: LovedGame[] }) {
  const [famous, setFamous] = useState<LovedGame[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<LovedGame[]>([]);
  const full = loved.length >= MAX_AMADOS;
  const isOn = (g: LovedGame) => loved.some((l) => l.id === g.id);

  useEffect(() => {
    let alive = true;
    fetch(`/api/comecar/jogos?plataformas=${platforms}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((body: { games?: LovedGame[] }) => alive && setFamous(body.games ?? []))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [platforms]);

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const search = (value: string) => {
    setQ(value);
    clearTimeout(timer.current);
    if (value.trim().length < 2) {
      setResults([]);
      return;
    }
    timer.current = setTimeout(() => {
      fetch(`/api/busca?q=${encodeURIComponent(value.trim())}`)
        .then((r) => (r.ok ? r.json() : { games: [] }))
        .then((body: { games?: LovedGame[] }) => setResults((body.games ?? []).slice(0, 6)))
        .catch(() => setResults([]));
    }, 300);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <>
      <p className="mb-4 text-sm text-zinc-400" aria-live="polite">
        {loved.length} de {MAX_AMADOS} escolhidos
      </p>
      <label htmlFor="comecar-busca" className="mb-1.5 block text-sm font-semibold text-zinc-200">
        Procurar outro jogo
      </label>
      <input
        id="comecar-busca"
        type="search"
        value={q}
        onChange={(e) => search(e.target.value)}
        placeholder="Ex.: Hollow Knight"
        className="w-full max-w-md rounded-md border border-white/15 bg-zinc-900 px-3 py-2 text-white placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-cyan-300"
      />
      {results.length > 0 && (
        <ul aria-label="Resultados da busca" className="mt-3 grid max-w-md gap-2">
          {results.map((g) => (
            <li key={g.id}>
              <LovedButton game={g} on={isOn(g)} full={full} small />
            </li>
          ))}
        </ul>
      )}
      {loved.some((l) => !famous?.some((f) => f.id === l.id)) && (
        <ul aria-label="Outros jogos escolhidos" className="mt-4 flex flex-wrap gap-2">
          {loved
            .filter((l) => !famous?.some((f) => f.id === l.id))
            .map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => toggleLovedGame(g)}
                  aria-label={`Tirar ${g.name}`}
                  className="pixel-corners border border-cyan-300/60 bg-cyan-300/10 px-3 py-1 text-sm font-semibold text-white"
                >
                  {g.name} <span aria-hidden="true">✕</span>
                </button>
              </li>
            ))}
        </ul>
      )}
      <div className="mt-6">
        {failed ? (
          <p className="text-sm text-zinc-400">Não foi possível carregar os jogos agora. Use a busca acima ou termine assim mesmo.</p>
        ) : famous === null ? (
          <p className="text-sm text-zinc-400">Carregando jogos…</p>
        ) : (
          <ul aria-label="Jogos conhecidos" className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {famous.map((g) => (
              <li key={g.id}>
                <LovedButton game={g} on={isOn(g)} full={full} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/** Configuração do jogador em 4 passos: consoles, estilos que curte, que dispensa e jogos amados. */
export function Comecar({ voltar }: { voltar: string }) {
  const router = useRouter();
  const conta = useConta();
  const gosto = useGosto() ?? EMPTY_GOSTO;
  const platforms = useMyPlatforms() ?? [];
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = true;
  }, [step]);

  const go = (n: number) => {
    setStep(n);
    window.scrollTo?.({ top: 0 });
  };
  const leave = (done: boolean) => {
    if (done) {
      finishOnboarding();
      dismissPlatformPrompt();
    } else {
      skipOnboarding();
    }
    router.push(voltar);
  };
  const last = step === STEPS.length - 1;
  // Quem já terminou a configuração está editando: nada de "pular", e o fim é "Salvar".
  const editing = gosto.feitoEm !== null;

  // A configuração é para quem tem conta: o gosto fica salvo nela.
  if (conta.status !== "user") {
    return (
      <div className="mx-auto max-w-4xl pt-8">
        <span className="tab">Novo jogo</span>
        <h1 className="mt-4 font-menu text-3xl font-semibold text-white sm:text-4xl">Seus consoles e seu gosto</h1>
        <p className="mt-2 max-w-2xl text-zinc-400">
          Conte em quais consoles você joga, que estilos curte e quais jogos já amou. As sugestões do site passam a seguir o seu gosto, em qualquer aparelho.
        </p>
        <div className="mt-6">
          {conta.status === "loading" ? (
            <div role="status" aria-label="Carregando" className="h-16 animate-pulse rounded-sm bg-zinc-800/60 motion-reduce:animate-none" />
          ) : conta.status === "anon" ? (
            <SignInPrompt providers={conta.providers} text="Entre para configurar." />
          ) : (
            <p className="text-sm text-zinc-400">As contas estão indisponíveis agora. Tente de novo mais tarde.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl pt-8">
      <div className="flex items-center justify-between gap-4">
        <span className="tab">{editing ? "Meu gosto" : "Novo jogo"}</span>
        <button type="button" onClick={() => (editing ? router.push(voltar) : leave(false))} className="text-sm text-zinc-400 hover:text-white">
          {editing ? "Fechar" : "Pular por agora"}
        </button>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <div aria-hidden="true" className="flex gap-1.5">
          {STEPS.map((s, i) => (
            <span key={s.title} className={`h-2.5 w-10 ${i <= step ? "bg-cyan-300" : "bg-white/10"} ${i === step ? "motion-safe:animate-pulse" : ""}`} />
          ))}
        </div>
        <p className="text-sm text-zinc-400">
          Passo {step + 1} de {STEPS.length}
        </p>
      </div>

      <h1 ref={heading} tabIndex={-1} className="mt-4 font-menu text-3xl font-semibold text-white outline-none sm:text-4xl">
        {STEPS[step].title}
      </h1>
      <p className="mt-2 max-w-2xl text-zinc-400">{STEPS[step].hint}</p>

      <div className="mt-6">
        {step === 0 && (
          <>
            <MyPlatformsPicker />
            {platforms.length === 0 && <p className="mt-4 text-sm text-zinc-500">Sem console marcado, o site mostra todas as plataformas.</p>}
          </>
        )}
        {step === 1 && <StylePicker list="gosta" exclude={[]} selected={gosto.gosta} />}
        {step === 2 && <StylePicker list="evita" exclude={gosto.gosta} selected={gosto.evita} />}
        {step === 3 && <LovedGamesPicker platforms={consolesCookieValue(platforms)} loved={gosto.amados} />}
      </div>

      <div className="sticky bottom-0 z-10 mt-10 flex items-center gap-4 border-t border-white/10 bg-zinc-950/95 py-4 backdrop-blur">
        {step > 0 && (
          <button type="button" onClick={() => go(step - 1)} className="text-sm font-semibold text-zinc-300 hover:text-white">
            Voltar
          </button>
        )}
        <button
          type="button"
          onClick={() => (last ? leave(true) : go(step + 1))}
          className="bg-brand-gradient ml-auto rounded-full px-6 py-2.5 text-sm font-bold text-zinc-950 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          {last ? (editing ? "Salvar" : "Terminar") : "Continuar"}
        </button>
      </div>
    </div>
  );
}
