import { MAX_TRIES } from "./dia";

export type Guess = { slug: string; name: string };
export type DayRecord = { guesses: Guess[]; solved: boolean; done: boolean };
export type MyStats = { played: number; wins: number; winRate: number; streak: number; maxStreak: number; distribution: number[] };

const DAY_MS = 86_400_000;
const shift = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

export function myStats(days: Record<string, DayRecord>, today: string): MyStats {
  const finished = Object.entries(days).filter(([, r]) => r.done);
  const distribution = Array.from({ length: MAX_TRIES }, () => 0);
  let wins = 0;
  for (const [, r] of finished) {
    if (!r.solved) continue;
    wins++;
    distribution[Math.min(MAX_TRIES, r.guesses.length) - 1]++;
  }
  // Sequência atual: dias seguidos acertados até hoje (ou até ontem, se hoje ainda não acabou).
  let streak = 0;
  let cursor = days[today]?.done ? today : shift(today, -1);
  while (days[cursor]?.solved) {
    streak++;
    cursor = shift(cursor, -1);
  }
  let maxStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const [day, r] of [...finished].sort(([a], [b]) => a.localeCompare(b))) {
    run = r.solved ? (prev !== null && shift(prev, 1) === day ? run + 1 : 1) : 0;
    prev = r.solved ? day : null;
    maxStreak = Math.max(maxStreak, run);
  }
  return { played: finished.length, wins, winRate: finished.length ? Math.round((wins / finished.length) * 100) : 0, streak, maxStreak, distribution };
}

/** "SavePoint #12 🎮 3/6" e os quadradinhos: vermelho erro, verde acerto, preto não usado. */
export function shareText(number: number, r: DayRecord, url: string): string {
  const used = r.guesses.length;
  const squares = Array.from({ length: MAX_TRIES }, (_, i) => (i < used ? (r.solved && i === used - 1 ? "🟩" : "🟥") : "⬛")).join("");
  return `SavePoint #${number} 🎮 ${r.solved ? used : "X"}/${MAX_TRIES}\n${squares}\n${url}`;
}
