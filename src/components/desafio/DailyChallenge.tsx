"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { GameSummary } from "@/lib/catalog/types";
import { addGuess, desafioStore, markReported, setAnswer, type Answer, type SavedDay } from "@/lib/browser/desafio";
import { MAX_TRIES, PIXELS } from "@/lib/desafio/dia";
import { myStats, shareText, type Guess } from "@/lib/desafio/estatisticas";

type Puzzle = {
  day: string;
  number: number;
  image: string | null;
  hints: { year: number | null; genres: string[] };
  stats: { played: number; solved: number; distribution: number[] } | null;
};

const DEBOUNCE_MS = 250;
const SKIP: Guess = { slug: "", name: "Pulou" };
const COVER_W = 264;
const COVER_H = 352;
const EMPTY_DAY: SavedDay = { guesses: [], solved: false, done: false };

/** A capa em blocos: desenha pequena e amplia sem suavizar. Nítida quando `pixels` é null. */
function PixelCover({ src, pixels }: { src: string; pixels: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (pixels === null) return;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        const big = canvas.current?.getContext("2d");
        if (!big) return;
        const small = document.createElement("canvas");
        small.width = pixels;
        small.height = Math.round((pixels * COVER_H) / COVER_W);
        const ctx = small.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, small.width, small.height);
        big.imageSmoothingEnabled = false;
        big.clearRect(0, 0, COVER_W, COVER_H);
        big.drawImage(small, 0, 0, COVER_W, COVER_H);
      } catch {
        // Sem canvas (navegador antigo): fica o fundo escuro.
      }
    };
    img.src = src;
  }, [src, pixels]);

  const frame = "aspect-[3/4] w-full max-w-[16.5rem] overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 shadow-2xl shadow-black/50";
  if (pixels === null) {
    // eslint-disable-next-line @next/next/no-img-element -- a mesma capa já carregada para o canvas
    return <img src={src} alt="" className={`${frame} object-cover`} />;
  }
  return <canvas ref={canvas} width={COVER_W} height={COVER_H} role="img" aria-label="Capa do jogo, pixelada" className={`${frame} [image-rendering:pixelated]`} />;
}

function GuessBox({ exclude, disabled, onPick }: { exclude: string[]; disabled: boolean; onPick: (g: GameSummary) => void }) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ term: string; games: GameSummary[] } | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/busca?q=${encodeURIComponent(term)}`);
        const data = (await res.json()) as { games?: GameSummary[] };
        if (!cancelled) setResults({ term, games: data.games ?? [] });
      } catch {
        if (!cancelled) setResults({ term, games: [] });
      }
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const shown = query.trim().length >= 2 && results ? results.games.filter((g) => !exclude.includes(g.slug)).slice(0, 6) : null;

  return (
    <div className="w-full">
      <label htmlFor={inputId} className="sr-only">
        Seu palpite
      </label>
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        disabled={disabled}
        placeholder="Digite o nome do jogo…"
        autoComplete="off"
        className="w-full rounded-xl border border-white/15 bg-zinc-900 px-4 py-3 text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-60"
      />
      {shown && (
        <div aria-live="polite" className="mt-2">
          {shown.length === 0 ? (
            <p className="px-1 text-sm text-zinc-500">Nenhum jogo encontrado.</p>
          ) : (
            <ul className="space-y-1 rounded-xl border border-white/10 bg-zinc-950 p-1">
              {shown.map((g) => (
                <li key={g.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setQuery("");
                      setResults(null);
                      onPick(g);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-zinc-100 hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300"
                  >
                    <span className="min-w-0 truncate">{g.name}</span>
                    {g.year !== null && <span className="shrink-0 text-xs text-zinc-500">{g.year}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function Stats({ record, puzzle }: { record: SavedDay; puzzle: Puzzle }) {
  const state = desafioStore.useValue();
  const s = myStats(state?.days ?? {}, puzzle.day);
  const max = Math.max(1, ...s.distribution);
  const today = record.done && record.solved ? record.guesses.length : null;
  return (
    <section aria-labelledby="desafio-stats" className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h2 id="desafio-stats" className="font-display text-base font-bold text-white">
        Suas estatísticas
      </h2>
      <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
        {[
          ["Jogos", s.played],
          ["% acertos", s.winRate],
          ["Sequência", s.streak],
          ["Recorde", s.maxStreak],
        ].map(([label, value]) => (
          <div key={label}>
            <dd className="font-display text-2xl font-bold text-white">{value}</dd>
            <dt className="text-xs text-zinc-400">{label}</dt>
          </div>
        ))}
      </dl>
      <ul aria-label="Acertos por tentativa" className="mt-4 space-y-1.5">
        {s.distribution.map((n, i) => (
          <li key={i} className="flex items-center gap-2 text-xs">
            <span className="w-3 text-zinc-400">{i + 1}</span>
            <span
              className={`rounded px-1.5 py-0.5 text-right font-semibold ${today === i + 1 ? "bg-emerald-500 text-zinc-950" : "bg-white/10 text-zinc-200"}`}
              style={{ width: `${Math.max(8, (n / max) * 100)}%` }}
            >
              {n}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ShareResult({ puzzle, record }: { puzzle: Puzzle; record: SavedDay }) {
  const [message, setMessage] = useState("");
  async function share() {
    const text = shareText(puzzle.number, record, `${location.origin}/desafio`);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setMessage("Resultado copiado!");
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) setMessage("Não foi possível compartilhar.");
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => void share()}
        className="bg-brand-gradient rounded-full px-5 py-2.5 text-sm font-bold text-zinc-950 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        Compartilhar resultado
      </button>
      <span role="status" className="text-sm text-emerald-200">
        {message}
      </span>
    </div>
  );
}

function AnswerLink({ answer }: { answer: Answer }) {
  const label = `${answer.name}${answer.year !== null ? ` (${answer.year})` : ""}`;
  return (
    <Link href={`/jogo/${answer.slug}`} className="font-semibold text-cyan-200 underline hover:text-white">
      {label}
    </Link>
  );
}

/** "Que jogo é esse?": a capa do dia começa pixelada e fica nítida a cada tentativa. */
export function DailyChallenge() {
  const state = desafioStore.useValue();
  const [puzzle, setPuzzle] = useState<Puzzle | null | "error">(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/desafio", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const p = (await r.json()) as Puzzle;
        if (alive) setPuzzle(p);
      })
      .catch(() => alive && setPuzzle("error"));
    return () => {
      alive = false;
    };
  }, []);

  const day = puzzle && puzzle !== "error" ? puzzle.day : null;
  const record: SavedDay = (day && state?.days[day]) || EMPTY_DAY;

  // Conta o resultado uma vez, quando a partida acaba (sem dizer de quem).
  useEffect(() => {
    if (!day || !record.done || !record.answer || record.reported) return;
    markReported(day);
    fetch("/api/desafio/resultado", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dia: day, tentativas: record.solved ? record.guesses.length : 0 }),
    }).catch(() => {});
  }, [day, record]);

  if (puzzle === "error") {
    return (
      <p role="alert" className="mt-8 text-center text-rose-300">
        Não foi possível carregar o desafio de hoje. Tente de novo em alguns minutos.
      </p>
    );
  }
  if (!puzzle || !state) return <div role="status" aria-label="Carregando desafio" className="mx-auto mt-8 aspect-[3/4] w-full max-w-[16.5rem] animate-pulse rounded-2xl bg-zinc-800/60 motion-reduce:animate-none" />;

  const p = puzzle;
  const tries = record.guesses.length;
  const wrong = record.solved ? tries - 1 : tries;

  async function reveal() {
    try {
      const r = await fetch("/api/desafio/palpite", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dia: p.day, desistir: true }) });
      const body = (await r.json()) as { answer?: Answer };
      if (body.answer) setAnswer(p.day, body.answer);
    } catch {
      setFailed(true);
    }
  }

  async function pick(g: GameSummary) {
    setBusy(true);
    setFailed(false);
    try {
      const r = await fetch("/api/desafio/palpite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dia: p.day, slug: g.slug, nome: g.name }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const body = (await r.json()) as { correct: boolean; answer?: Answer };
      addGuess(p.day, { slug: g.slug, name: g.name }, body.correct, body.answer);
      if (!body.correct && tries + 1 >= MAX_TRIES) await reveal();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  function skip() {
    addGuess(p.day, SKIP, false);
    if (tries + 1 >= MAX_TRIES) void reveal();
  }

  const pixels = record.done ? null : PIXELS[Math.min(tries, MAX_TRIES - 1)];
  const others = p.stats;

  return (
    <div className="mx-auto mt-6 grid max-w-4xl gap-8 md:grid-cols-[16.5rem_minmax(0,1fr)]">
      <div className="flex flex-col items-center gap-3">
        {p.image ? <PixelCover src={p.image} pixels={pixels} /> : null}
        {!record.done && <p className="text-sm font-semibold text-zinc-300">Tentativa {tries + 1} de {MAX_TRIES}</p>}
      </div>

      <div className="space-y-5">
        {record.done ? (
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-white">
              {record.solved ? (tries === 1 ? "Acertou de primeira!" : `Acertou em ${tries}!`) : "Não foi dessa vez"}
            </h2>
            {record.answer && (
              <p className="text-zinc-300">
                Era <AnswerLink answer={record.answer} />.
              </p>
            )}
            <ShareResult puzzle={p} record={record} />
            <p className="text-sm text-zinc-400">Volte amanhã para o desafio #{p.number + 1}.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <GuessBox exclude={record.guesses.map((g) => g.slug)} disabled={busy} onPick={(g) => void pick(g)} />
            <button type="button" onClick={skip} disabled={busy} className="text-sm font-semibold text-zinc-400 underline hover:text-white disabled:opacity-50">
              Pular tentativa
            </button>
            {failed && (
              <p role="alert" className="text-sm text-rose-300">
                Não deu para conferir agora. Tente de novo.
              </p>
            )}
            {wrong >= 2 && (
              <ul aria-label="Dicas" className="space-y-1 rounded-xl border border-amber-300/20 bg-amber-300/5 px-4 py-3 text-sm text-amber-100">
                {wrong >= 2 && p.hints.year !== null && <li>Lançado em {p.hints.year}</li>}
                {wrong >= 3 && p.hints.genres.length > 0 && <li>Gêneros: {p.hints.genres.join(", ")}</li>}
              </ul>
            )}
          </div>
        )}

        {tries > 0 && (
          <ol aria-label="Seus palpites" className="space-y-1.5">
            {record.guesses.map((g, i) => {
              const right = record.solved && i === tries - 1;
              return (
                <li
                  key={`${g.slug}-${i}`}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${right ? "bg-emerald-500/20 text-emerald-100" : "bg-rose-500/10 text-zinc-300"}`}
                >
                  <span aria-hidden="true">{right ? "✓" : "✕"}</span>
                  <span className={g.slug ? "" : "italic text-zinc-500"}>{g.name}</span>
                </li>
              );
            })}
          </ol>
        )}

        <p className="text-sm text-zinc-400">
          {others && others.played > 0 ? `Hoje: ${others.solved} de ${others.played} ${others.played === 1 ? "pessoa acertou" : "pessoas acertaram"}` : "Ninguém jogou ainda hoje. Seja a primeira pessoa!"}
        </p>
        <Stats record={record} puzzle={p} />
      </div>
    </div>
  );
}
