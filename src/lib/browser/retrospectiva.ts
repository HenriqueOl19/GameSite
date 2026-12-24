import { isEndless } from "@/lib/catalog/ficha";
import type { PlatformFamily } from "@/lib/catalog/types";
import type { ListItem } from "./lista";

export type Recap = {
  year: number;
  /** Zerados no ano, do mais recente ao mais antigo. */
  games: ListItem[];
  /** Horas: as da Steam quando há; senão o tempo médio para zerar (sem os jogos sem fim definido). */
  hours: number;
  /** Quantos jogos entraram na soma de horas. */
  withTime: number;
  /** Quantos desses usaram as horas reais da Steam. */
  steamCount: number;
  topGenres: { name: string; count: number }[];
  topPlatforms: { family: PlatformFamily; count: number }[];
  /** Jogos zerados por mês (0 = janeiro). */
  months: number[];
  busiestMonth: { month: number; count: number } | null;
};

/** Quando o jogo foi zerado. Zerados antes de guardar a data usam quando entraram na lista. */
const finishedTime = (i: ListItem) => i.finishedAt ?? i.addedAt;

function top<K extends string>(keys: K[], limit: number): { key: K; count: number }[] {
  const counts = new Map<K, number>();
  for (const k of keys) counts.set(k, (counts.get(k) ?? 0) + 1);
  return [...counts.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
    .slice(0, limit);
}

/** Retrospectiva de um ano a partir da lista do navegador. `times`: segundos para zerar por id do jogo. */
export function buildRecap(items: ListItem[], year: number, times: Record<number, number>): Recap {
  const games = items
    .filter((i) => i.status === "zerei" && finishedTime(i) > 0 && new Date(finishedTime(i)).getFullYear() === year)
    .sort((a, b) => finishedTime(b) - finishedTime(a));
  let seconds = 0;
  let withTime = 0;
  let steamCount = 0;
  const months = Array.from({ length: 12 }, () => 0);
  for (const g of games) {
    const t = times[g.id];
    if (g.steamMinutes && g.steamMinutes > 0) {
      seconds += g.steamMinutes * 60;
      withTime++;
      steamCount++;
    } else if (t && t > 0 && !isEndless(t)) {
      seconds += t;
      withTime++;
    }
    months[new Date(finishedTime(g)).getMonth()]++;
  }
  const max = Math.max(0, ...months);
  return {
    year,
    games,
    hours: Math.round(seconds / 3600),
    withTime,
    steamCount,
    topGenres: top(games.flatMap((g) => g.genres), 5).map(({ key, count }) => ({ name: key, count })),
    topPlatforms: top(games.flatMap((g) => g.platformFamilies), 5).map(({ key, count }) => ({ family: key, count })),
    months,
    busiestMonth: max > 0 ? { month: months.indexOf(max) + 1, count: max } : null,
  };
}

/** Anos com jogos zerados, do mais recente; o ano atual sempre aparece. */
export function recapYears(items: ListItem[], currentYear: number): number[] {
  const years = new Set([currentYear]);
  for (const i of items) if (i.status === "zerei" && finishedTime(i) > 0) years.add(new Date(finishedTime(i)).getFullYear());
  return [...years].sort((a, b) => b - a);
}
