"use client";

import { useEffect, useState } from "react";
import { useConta } from "@/lib/browser/conta";
import { useList } from "@/lib/browser/lista";
import { setGoal, setShowGoalPref, useGoals, useShowGoal } from "@/lib/browser/metas";
import { useTimesToBeat } from "@/lib/browser/tempos";
import { challengeDone, challengeFor, challengesDone, gameBadges, goalProgress, streak, type Badge, type GoalProgress, type MotorItem } from "@/lib/conquistas/motor";
import { MAX_GOAL } from "@/lib/metas/validar";

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const SUGGESTIONS = [12, 24, 52];
const MAX_SLOTS = 60;
const panel = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";
const chip =
  "rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";
const months = (n: number) => (n === 1 ? "1 mês" : `${n} meses`);

/** Um espaço por jogo da meta, como slots de save; metas grandes viram uma barra contínua. */
function Slots({ done, target }: { done: number; target: number }) {
  if (target > MAX_SLOTS) {
    return (
      <div aria-hidden="true" className="mt-4 h-3 rounded-full bg-white/5">
        <div className="bg-brand-gradient h-full rounded-full" style={{ width: `${Math.min(100, (done / target) * 100)}%` }} />
      </div>
    );
  }
  return (
    <ol aria-hidden="true" className="mt-4 grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.min(target, 12)}, minmax(0, 1fr))` }}>
      {Array.from({ length: target }, (_, i) => (
        <li key={i} className={`h-3 rounded-sm ${i < done ? "bg-brand-gradient" : "border border-white/10 bg-white/[0.04]"}`} />
      ))}
    </ol>
  );
}

function GoalEditor({ year, current, onDone }: { year: number; current: number | null; onDone: () => void }) {
  const [custom, setCustom] = useState(current && !SUGGESTIONS.includes(current) ? String(current) : "");
  const n = Number(custom);
  const valid = Number.isInteger(n) && n >= 1 && n <= MAX_GOAL;
  const pick = (target: number | null) => {
    setGoal(year, target);
    onDone();
  };
  return (
    <div>
      <p className="text-lg text-zinc-100">Quantos jogos você quer zerar em {year}?</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" onClick={() => pick(s)} aria-pressed={current === s} className={chip}>
            {s} jogos
          </button>
        ))}
      </div>
      <form
        className="mt-3 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) pick(n);
        }}
      >
        <label className="text-sm text-zinc-400">
          Outro número
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_GOAL}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            className="mt-1 block w-28 rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
          />
        </label>
        <button type="submit" disabled={!valid} className={`${chip} disabled:opacity-50`}>
          Definir meta
        </button>
        {current !== null && (
          <>
            <button type="button" onClick={onDone} className="px-2 py-2 text-sm text-zinc-400 hover:text-white">
              Cancelar
            </button>
            <button type="button" onClick={() => pick(null)} className="px-2 py-2 text-sm text-rose-300 hover:text-rose-200">
              Remover meta
            </button>
          </>
        )}
      </form>
    </div>
  );
}

function paceText(g: GoalProgress): string {
  if (g.status === "batida") return `Meta batida! Você zerou ${g.done} de ${g.target}.`;
  if (g.status === "no-ritmo") return "No ritmo";
  return `Faltam ${g.behind} para acompanhar o ano`;
}

function GoalCard({ items, year, now }: { items: MotorItem[]; year: number; now: number }) {
  const goals = useGoals();
  const conta = useConta();
  const showGoal = useShowGoal();
  const [editing, setEditing] = useState(false);
  const target = goals?.[year] ?? null;
  const g = target !== null ? goalProgress(items, year, target, now) : null;
  return (
    <section aria-labelledby="meta-titulo" className={`${panel} sm:col-span-2`}>
      <h2 id="meta-titulo" className="font-display text-xl font-bold text-white">
        Meta de {year}
      </h2>
      <div className="mt-3">
        {g === null || editing ? (
          <GoalEditor year={year} current={target} onDone={() => setEditing(false)} />
        ) : (
          <>
            <p className="font-display text-3xl font-bold text-white">
              {g.done} de {g.target} zerados em {year}
            </p>
            <Slots done={g.done} target={g.target} />
            <p className={`mt-3 text-sm ${g.status === "atras" ? "text-amber-200" : "text-emerald-200"}`}>
              {g.status === "batida" ? "🎉 " : ""}
              {paceText(g)}
            </p>
            <button type="button" onClick={() => setEditing(true)} className="mt-3 text-sm text-zinc-400 underline hover:text-white">
              Trocar meta
            </button>
          </>
        )}
      </div>
      {conta.status === "user" && target !== null && (
        <label className="mt-4 flex items-center gap-2 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={showGoal ?? false}
            disabled={showGoal === null}
            onChange={(e) => setShowGoalPref(e.target.checked)}
            className="h-4 w-4 accent-cyan-400"
          />
          Mostrar minha meta no perfil público
        </label>
      )}
    </section>
  );
}

function BadgeItem({ b }: { b: Badge }) {
  return (
    <li
      data-earned={b.earned}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${
        b.earned ? "border border-violet-400/40 bg-gradient-to-br from-violet-500/15 to-cyan-400/10" : "border border-dashed border-white/15"
      }`}
    >
      <span aria-hidden="true" className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg ${b.earned ? "bg-white/10" : "bg-white/5 opacity-50 grayscale"}`}>
        {b.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-sm font-semibold ${b.earned ? "text-white" : "text-zinc-300"}`}>{b.label}</span>
        {b.earned ? <span className="sr-only">(conquistado)</span> : <span className="block text-xs text-zinc-500">{b.hint}</span>}
        {!b.earned && b.progress && (
          <span className="mt-1.5 flex items-center gap-2">
            <span aria-hidden="true" className="h-1 flex-1 rounded-full bg-white/5">
              <span className="bg-brand-gradient block h-full rounded-full" style={{ width: `${(b.progress.current / b.progress.target) * 100}%` }} />
            </span>
            <span className="text-xs tabular-nums text-zinc-400">
              {b.progress.current} de {b.progress.target}
            </span>
          </span>
        )}
      </span>
    </li>
  );
}

/** Curtidas da lista mais curtida de quem está conectado (selo Curador). */
function useMaxListLikes(on: boolean): number {
  const [likes, setLikes] = useState(0);
  useEffect(() => {
    if (!on) return;
    let alive = true;
    fetch("/api/listas?minhas=1", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ mine?: { likes?: unknown }[] }>) : { mine: [] }))
      .then((b) => {
        if (alive) setLikes(Math.max(0, ...(b.mine ?? []).map((l) => (typeof l.likes === "number" ? l.likes : 0))));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [on]);
  return on ? likes : 0;
}

/** Jogos de cada mês do clube (público), para os selos do clube; [] enquanto carrega ou se falhar. */
function useClubGames(): { month: string; slug: string }[] {
  const [games, setGames] = useState<{ month: string; slug: string }[]>([]);
  useEffect(() => {
    let alive = true;
    fetch("/api/clube/historico")
      .then((r) => (r.ok ? (r.json() as Promise<{ games?: { month: string; slug: string }[] }>) : { games: [] }))
      .then((b) => {
        if (alive && Array.isArray(b.games)) setGames(b.games);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return games;
}

/** Metas, sequência, desafio do mês e selos: tudo calculado da lista do navegador (funciona sem conta). */
export function Conquistas({ now: nowProp }: { now?: number }) {
  const [now] = useState(() => nowProp ?? Date.now());
  const list = useList();
  const goals = useGoals();
  const conta = useConta();
  const items: MotorItem[] = list ? Object.values(list) : [];
  const times = useTimesToBeat(items.filter((i) => i.status === "zerei").map((i) => i.id));
  const maxListLikes = useMaxListLikes(conta.status === "user");
  const clubGames = useClubGames();
  if (list === null) return <div role="status" aria-label="Carregando as conquistas" className="mt-8 h-64 animate-pulse rounded-2xl bg-zinc-800/50 motion-reduce:animate-none" />;

  const date = new Date(now);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const s = streak(items, now);
  const ch = challengeFor(year, month);
  const chDone = challengeDone(ch, items, times, year, month);
  const totalChallenges = challengesDone(items, times, now);
  const badges = gameBadges(items, { now, times, goals: goals ?? {}, maxListLikes, clubGames });
  const earned = badges.filter((b) => b.earned).length;

  return (
    <div className="mt-6 space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <GoalCard items={items} year={year} now={now} />
        <section aria-labelledby="sequencia-titulo" className={panel}>
          <h2 id="sequencia-titulo" className="font-display text-lg font-bold text-white">
            Sequência
          </h2>
          {s.current > 0 ? (
            <p className="mt-2 font-display text-3xl font-bold text-white">{s.current === 1 ? "1 mês" : `${s.current} meses seguidos`}</p>
          ) : (
            <p className="mt-2 text-zinc-300">Zere um jogo este mês para começar uma sequência.</p>
          )}
          <p className="mt-1 text-sm text-zinc-400">Meses seguidos com pelo menos um jogo zerado. Recorde: {months(s.best)}.</p>
        </section>
        <section aria-labelledby="desafio-titulo" className={panel}>
          <h2 id="desafio-titulo" className="font-display text-lg font-bold text-white">
            Desafio de {MONTHS[month - 1]}
          </h2>
          <p className="mt-2 text-lg text-zinc-100">{ch.title}</p>
          <p className="text-sm text-zinc-400">{ch.hint}</p>
          <p className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${chDone ? "bg-emerald-500/20 text-emerald-100" : "bg-white/5 text-zinc-300"}`}>
            {chDone ? "✓ Cumprido" : "Ainda não cumprido"}
          </p>
          <p className="mt-3 text-sm text-zinc-400">
            {totalChallenges === 1 ? "1 desafio cumprido" : `${totalChallenges} desafios cumpridos`} até agora. Todo mês tem um novo.
          </p>
        </section>
      </div>

      <section aria-labelledby="selos-titulo">
        <div className="flex items-baseline gap-3">
          <h2 id="selos-titulo" className="font-display text-xl font-bold text-white">
            Selos
          </h2>
          <p className="text-sm text-zinc-400">
            {earned} de {badges.length}
          </p>
        </div>
        <ul aria-label="Selos" className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b) => (
            <BadgeItem key={b.id} b={b} />
          ))}
        </ul>
      </section>
    </div>
  );
}
