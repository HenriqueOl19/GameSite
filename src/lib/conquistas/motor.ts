import type { PlatformFamily } from "@/lib/catalog/types";
import { clubMonth } from "@/lib/clube/datas";

/** O que o motor precisa de cada jogo da lista (serve no navegador e no servidor). */
export type MotorItem = {
  id: number;
  slug: string;
  status: "quero" | "jogando" | "pausado" | "desejo" | "zerei";
  addedAt: number;
  finishedAt?: number;
  genres: string[];
  platformFamilies: PlatformFamily[];
  year: number | null;
  steamMinutes?: number;
};
export type Times = Record<number, number>;
export type Badge = { id: string; label: string; icon: string; hint: string; earned: boolean; progress?: { current: number; target: number } };
export type Challenge = { id: string; title: string; hint: string; check: (month: MotorItem[], ctx: { before: MotorItem[]; times: Times; year: number }) => boolean };

const DAY = 86_400_000;
const HOUR = 3600;

/** Quando foi zerado; os antigos (sem data) contam quando entraram na lista. */
export const finishedTime = (i: MotorItem) => i.finishedAt ?? i.addedAt;
const finished = (items: MotorItem[]) => items.filter((i) => i.status === "zerei" && finishedTime(i) > 0);
const monthKey = (ms: number) => {
  const d = new Date(ms);
  return d.getFullYear() * 12 + d.getMonth();
};
const yearOf = (ms: number) => new Date(ms).getFullYear();

/** Meses seguidos com pelo menos um jogo zerado. O mês atual ainda sem jogo não quebra a sequência. */
export function streak(items: MotorItem[], now: number): { current: number; best: number } {
  const months = new Set(finished(items).map((i) => monthKey(finishedTime(i))));
  if (months.size === 0) return { current: 0, best: 0 };
  const sorted = [...months].sort((a, b) => a - b);
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    run = sorted[i] === sorted[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  let k = monthKey(now);
  if (!months.has(k)) k--;
  let current = 0;
  while (months.has(k)) {
    current++;
    k--;
  }
  return { current, best };
}

export type GoalProgress = { year: number; done: number; target: number; status: "batida" | "no-ritmo" | "atras"; behind: number; expected: number };

/** Progresso da meta do ano e o ritmo esperado até hoje. */
export function goalProgress(items: MotorItem[], year: number, target: number, now: number): GoalProgress {
  const done = finished(items).filter((i) => yearOf(finishedTime(i)) === year).length;
  const start = new Date(year, 0, 1).getTime();
  const end = new Date(year + 1, 0, 1).getTime();
  const fraction = Math.min(1, Math.max(0, (now - start) / (end - start)));
  const expected = Math.floor(target * fraction);
  const behind = Math.max(0, expected - done);
  const status = done >= target ? "batida" : behind === 0 ? "no-ritmo" : "atras";
  return { year, done, target, status, behind, expected };
}

export const CHALLENGES: Challenge[] = [
  { id: "curto", title: "Zere um jogo curto", hint: "Um jogo de até 10 h (tempo médio para zerar).", check: (m, { times }) => m.some((g) => (times[g.id] ?? 0) > 0 && times[g.id] <= 10 * HOUR) },
  { id: "fila-antiga", title: "Tire um jogo antigo da fila", hint: "Zere um jogo que está na sua lista há mais de 1 ano.", check: (m) => m.some((g) => finishedTime(g) - g.addedAt >= 365 * DAY) },
  {
    id: "estilo-novo",
    title: "Experimente um estilo novo",
    hint: "Zere um jogo de um estilo que você nunca tinha zerado.",
    check: (m, { before }) => {
      const known = new Set(before.flatMap((g) => g.genres));
      return m.some((g) => g.genres.some((s) => !known.has(s)));
    },
  },
  { id: "classico", title: "Jogue um clássico", hint: "Zere um jogo lançado há 10 anos ou mais.", check: (m, { year }) => m.some((g) => g.year !== null && g.year <= year - 10) },
  { id: "dupla", title: "Dose dupla", hint: "Zere 2 jogos no mês.", check: (m) => m.length >= 2 },
  { id: "indie", title: "Mês indie", hint: "Zere um jogo indie.", check: (m) => m.some((g) => g.genres.includes("Indie")) },
  { id: "lancamento", title: "Em dia com os lançamentos", hint: "Zere um jogo lançado este ano.", check: (m, { year }) => m.some((g) => g.year === year) },
];

/** O desafio de um mês (1 a 12): gira pela lista, um diferente a cada mês. */
export const challengeFor = (year: number, month: number): Challenge => CHALLENGES[(year * 12 + month - 1) % CHALLENGES.length];

/** O desafio foi cumprido no mês, pelos jogos zerados nele. */
export function challengeDone(ch: Challenge, items: MotorItem[], times: Times, year: number, month: number): boolean {
  const key = year * 12 + month - 1;
  const done = finished(items);
  const inMonth = done.filter((g) => monthKey(finishedTime(g)) === key);
  if (inMonth.length === 0) return false;
  const before = done.filter((g) => monthKey(finishedTime(g)) < key);
  return ch.check(inMonth, { before, times, year });
}

/** Quantos desafios mensais foram cumpridos, do mês do primeiro jogo zerado até agora. */
export function challengesDone(items: MotorItem[], times: Times, now: number): number {
  const done = finished(items);
  if (done.length === 0) return 0;
  const first = Math.min(...done.map((g) => monthKey(finishedTime(g))));
  let count = 0;
  for (let k = first; k <= monthKey(now); k++) {
    const year = Math.floor(k / 12);
    const month = (k % 12) + 1;
    if (challengeDone(challengeFor(year, month), items, times, year, month)) count++;
  }
  return count;
}

type BadgeCtx = { now: number; times?: Times; goals?: Record<number, number>; maxListLikes?: number; clubGames?: { month: string; slug: string }[] };

/** Meses do clube em que o jogo do mês foi zerado dentro do próprio mês (fuso de Brasília, como o clube). */
export function clubMonthsDone(items: MotorItem[], clubGames: { month: string; slug: string }[]): number {
  const done = finished(items);
  return clubGames.filter((c) => done.some((g) => g.slug === c.slug && clubMonth(finishedTime(g)) === c.month)).length;
}

const count = (id: string, label: string, icon: string, hint: string, current: number, target: number): Badge => ({
  id, label, icon, hint, earned: current >= target, progress: { current: Math.min(current, target), target },
});

/** Selos de jogo, calculados da lista. Os que precisam de tempos/meta/listas só contam quando o dado vem. */
export function gameBadges(items: MotorItem[], ctx: BadgeCtx): Badge[] {
  const done = finished(items);
  const n = done.length;
  const genres = new Set(done.flatMap((g) => g.genres));
  const families = new Set(done.flatMap((g) => g.platformFamilies));
  const withGenre = (name: string) => done.filter((g) => g.genres.includes(name)).length;
  const times = ctx.times ?? {};
  const short = done.filter((g) => (times[g.id] ?? 0) > 0 && times[g.id] <= 5 * HOUR).length;
  const queue = items.filter((i) => i.status === "quero").length;
  const { best } = streak(items, ctx.now);
  const clubDone = clubMonthsDone(items, ctx.clubGames ?? []);
  const goalHit = Object.entries(ctx.goals ?? {}).some(([y, t]) => t > 0 && done.filter((g) => yearOf(finishedTime(g)) === Number(y)).length >= t);
  return [
    count("zerou-1", "Primeiro zerado", "🎮", "Marque um jogo como Zerei", n, 1),
    count("zerou-10", "Dez na conta", "🔟", "Zere 10 jogos", n, 10),
    count("zerou-25", "Veterano", "🎖️", "Zere 25 jogos", n, 25),
    count("zerou-50", "Lenda", "🏆", "Zere 50 jogos", n, 50),
    count("zerou-100", "Centenário", "💯", "Zere 100 jogos", n, 100),
    { id: "fila-limpa", label: "Fila limpa", icon: "🧹", hint: "Deixe o Quero jogar vazio com 10 ou mais jogos zerados", earned: queue === 0 && n >= 10 },
    count("ecletico", "Eclético", "🎨", "Zere jogos de 5 estilos diferentes", genres.size, 5),
    count("indie", "Indie de coração", "🌱", "Zere 10 jogos indie", withGenre("Indie"), 10),
    count("rpgista", "Aventureiro de RPG", "🗡️", "Zere 5 RPGs", withGenre("RPG"), 5),
    count("curtinhos", "Curtinhos", "⏱️", "Zere 5 jogos de até 5 h", short, 5),
    { id: "maratonista", label: "Maratonista", icon: "🏃", hint: "Tenha 100 h na Steam em um jogo", earned: items.some((i) => (i.steamMinutes ?? 0) >= 6000) },
    { id: "arqueologo", label: "Arqueólogo", icon: "🏺", hint: "Zere um jogo lançado antes de 2000", earned: done.some((g) => g.year !== null && g.year < 2000) },
    { id: "day-one", label: "Day one", icon: "📅", hint: "Zere um jogo no mesmo ano em que ele saiu", earned: done.some((g) => g.year !== null && g.year === yearOf(finishedTime(g))) },
    count("multiplataforma", "Multiplataforma", "🕹️", "Zere jogos de 3 famílias de plataforma (PC, PlayStation, Xbox…)", families.size, 3),
    count("colecionador", "Colecionador", "📚", "Tenha 100 jogos na sua lista", items.length, 100),
    { id: "meta-batida", label: "Meta batida", icon: "🎯", hint: "Bata a sua meta do ano", earned: goalHit },
    count("sequencia-3", "Embalado", "🔥", "Zere jogos 3 meses seguidos", best, 3),
    count("sequencia-6", "Imparável", "⚡", "Zere jogos 6 meses seguidos", best, 6),
    count("desafiante", "Desafiante", "🧩", "Cumpra 3 desafios do mês", challengesDone(items, times, ctx.now), 3),
    count("curador", "Curador", "📝", "Tenha uma lista da comunidade com 10 curtidas", ctx.maxListLikes ?? 0, 10),
    count("membro-clube", "Membro do clube", "🎟️", "Zere o jogo do Clube do mês dentro do mês", clubDone, 1),
    count("clube-fiel", "Clube fiel", "🤝", "Zere o jogo do Clube do mês em 3 meses", clubDone, 3),
  ];
}
