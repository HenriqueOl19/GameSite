"use client";

import { isUnreleased } from "@/lib/catalog/lancamento";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { moveToTopOfBacklog, useList, type ListItem } from "@/lib/browser/lista";
import { champion, currentPair, pick, roundName, startDuel, type Duel } from "@/lib/duelo";

type Mode = "zerados" | "fila";
const MIN = 3;

const MODES: { id: Mode; label: string; empty: string }[] = [
  { id: "zerados", label: "Seu favorito", empty: `Marque pelo menos ${MIN} jogos como Zerei para descobrir o seu favorito.` },
  { id: "fila", label: "Qual jogar agora?", empty: `Salve pelo menos ${MIN} jogos como Quero jogar para decidir qual começar.` },
];

function Contender({ game, side, onPick }: { game: ListItem; side: "esquerda" | "direita"; onPick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Escolher ${game.name}`}
      onClick={onPick}
      className="group flex w-full flex-col items-center gap-3 text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
    >
      <span className="pixel-corners relative block aspect-[3/4] w-full max-w-56 overflow-hidden bg-zinc-800 transition duration-200 group-hover:-translate-y-1 group-hover:ring-2 group-hover:ring-cyan-300 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
        {game.coverUrl ? (
          <Image src={game.coverUrl} alt="" fill sizes="(max-width: 640px) 45vw, 224px" className="object-cover" />
        ) : (
          <span className="flex h-full items-end p-3 text-sm text-zinc-300">{game.name}</span>
        )}
      </span>
      <span className="font-semibold text-white">{game.name}</span>
      <span aria-hidden="true" className="hidden text-xs text-zinc-500 sm:block">
        tecla {side === "esquerda" ? "←" : "→"}
      </span>
    </button>
  );
}

/** Duelo: dois jogos por vez, até sobrar o favorito (dos zerados) ou o próximo a jogar (da fila). */
export function Duelo() {
  const list = useList();
  const [mode, setMode] = useState<Mode>("zerados");
  const [restart, setRestart] = useState(0);
  const [played, setPlayed] = useState<{ key: string; duel: Duel } | null>(null);
  const [moved, setMoved] = useState<string | null>(null);

  // Na fila, jogo que ainda não saiu não entra: não dá para jogá-lo agora.
  const items = Object.values(list ?? {}).filter((i) => (mode === "zerados" ? i.status === "zerei" : i.status === "quero" && !isUnreleased(i)));
  const byslug = new Map(items.map((i) => [i.slug, i]));
  const poolKey = items.map((i) => i.slug).sort().join(",");
  const startKey = `${mode}|${poolKey}|${restart}`;
  const initial = useMemo(() => {
    const slugs = startKey.split("|")[1];
    return slugs && slugs.split(",").length >= MIN ? startDuel(slugs.split(",")) : null;
  }, [startKey]);
  const duel = played?.key === startKey ? played.duel : initial;
  const pair = duel ? currentPair(duel) : null;

  const choose = (slug: string) => duel && setPlayed({ key: startKey, duel: pick(duel, slug) });
  const chooseRef = useRef(choose);
  const pairRef = useRef(pair);
  useEffect(() => {
    chooseRef.current = choose;
    pairRef.current = pair;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const p = pairRef.current;
      if (!p || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowLeft") chooseRef.current(p[0]);
      else if (e.key === "ArrowRight") chooseRef.current(p[1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (list === null) return <div role="status" aria-label="Carregando" className="mt-8 h-72 animate-pulse rounded-sm bg-zinc-800/60 motion-reduce:animate-none" />;

  const winner = duel ? champion(duel) : null;
  const winnerGame = winner ? byslug.get(winner) : undefined;
  const runnerUp = duel?.eliminated.at(-1);
  const left = pair ? byslug.get(pair[0]) : undefined;
  const right = pair ? byslug.get(pair[1]) : undefined;
  const meta = MODES.find((m) => m.id === mode)!;

  return (
    <>
      <div role="group" aria-label="Tipo de duelo" className="mt-6 flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            onClick={() => {
              setMode(m.id);
              setMoved(null);
            }}
            className={`pixel-corners border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 ${
              mode === m.id ? "border-violet-400/70 bg-violet-500/20 text-white" : "border-white/15 bg-white/5 text-zinc-300 hover:text-white"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {!duel ? (
        <div className="mt-8 panel p-6">
          <p className="text-zinc-300">{meta.empty}</p>
          <Link href="/em-alta" className="mt-3 inline-block text-sm font-semibold text-cyan-300 hover:text-cyan-200">
            Ver jogos em alta
          </Link>
        </div>
      ) : winnerGame ? (
        <section className="mt-10 flex flex-col items-center text-center" aria-live="polite">
          <span className="tab">{mode === "zerados" ? "Campeão" : "Próximo jogo"}</span>
          <div className="pixel-corners relative mt-5 aspect-[3/4] w-48 overflow-hidden bg-zinc-800 ring-2 ring-cyan-300 motion-safe:animate-[pulse_2s_ease-in-out_1]">
            {winnerGame.coverUrl && <Image src={winnerGame.coverUrl} alt="" fill sizes="192px" className="object-cover" />}
          </div>
          <h2 className="mt-5 font-menu text-3xl font-semibold text-white">
            {mode === "zerados" ? "Seu favorito" : "Jogue agora"}: {winnerGame.name}
          </h2>
          {runnerUp && byslug.get(runnerUp) && <p className="mt-1 text-sm text-zinc-400">Na final, ganhou de {byslug.get(runnerUp)!.name}.</p>}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            {mode === "fila" &&
              (moved === winnerGame.slug ? (
                <p className="text-sm font-semibold text-emerald-300">Está no topo da sua fila.</p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    moveToTopOfBacklog(winnerGame.slug);
                    setMoved(winnerGame.slug);
                  }}
                  className="bg-brand-gradient rounded-full px-5 py-2.5 text-sm font-bold text-zinc-950 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                >
                  Pôr no topo da fila
                </button>
              ))}
            <Link href={`/jogo/${winnerGame.slug}`} className="text-sm font-semibold text-cyan-300 hover:text-cyan-200">
              Ver o jogo
            </Link>
            <button
              type="button"
              onClick={() => {
                setRestart((n) => n + 1);
                setMoved(null);
              }}
              className="pixel-corners border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
            >
              Duelar de novo
            </button>
          </div>
        </section>
      ) : left && right ? (
        <section className="mt-8" aria-labelledby="duelo-rodada">
          <div className="text-center">
            <h2 id="duelo-rodada" className="font-menu text-2xl font-semibold text-white">
              {roundName(duel)}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Duelo {duel.index / 2 + 1} de {Math.floor(duel.round.length / 2)}. Qual você prefere?
            </p>
          </div>
          <div className="mx-auto mt-6 grid max-w-xl grid-cols-[1fr_auto_1fr] items-center gap-4 sm:gap-8">
            <Contender key={left.slug} game={left} side="esquerda" onPick={() => choose(left.slug)} />
            <span aria-hidden="true" className="font-menu text-2xl text-violet-300">
              VS
            </span>
            <Contender key={right.slug} game={right} side="direita" onPick={() => choose(right.slug)} />
          </div>
        </section>
      ) : null}
    </>
  );
}
