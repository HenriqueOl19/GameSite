import type { UpcomingGame } from "./catalog";

export type CalendarDay = { day: number; weekday: string; games: UpcomingGame[] };
export type CalendarMonth = { key: string; label: string; days: CalendarDay[]; undated: UpcomingGame[] };
export type Calendar = { months: CalendarMonth[]; later: UpcomingGame[] };

const TZ = "America/Sao_Paulo";
const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const WEEKDAYS: Record<string, string> = { Sun: "dom", Mon: "seg", Tue: "ter", Wed: "qua", Thu: "qui", Fri: "sex", Sat: "sáb" };

/** Ano, mês, dia e dia da semana de um timestamp (segundos) em Brasília. */
function parts(ts: number): { year: number; month: number; day: number; weekday: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", weekday: "short" })
      .formatToParts(new Date(ts * 1000))
      .map((x) => [x.type, x.value]),
  );
  return { year: Number(p.year), month: Number(p.month), day: Number(p.day), weekday: WEEKDAYS[p.weekday] ?? "" };
}

const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}`;

/**
 * Calendário de lançamentos: jogos com dia exato ficam no dia (fuso de Brasília); só com o mês, no fim do mês
 * ("Sem dia definido"); com trimestre, ano ou sem data, em "Mais para frente". A ordem de entrada é mantida dentro de cada grupo.
 */
export function groupCalendar(games: UpcomingGame[]): Calendar {
  const months = new Map<string, CalendarMonth>();
  const later: UpcomingGame[] = [];
  const monthOf = (year: number, month: number) => {
    const key = monthKey(year, month);
    let m = months.get(key);
    if (!m) {
      m = { key, label: `${MONTHS[month - 1]} de ${year}`, days: [], undated: [] };
      months.set(key, m);
    }
    return m;
  };
  for (const game of games) {
    const r = game.release;
    if (r.precision === "day" && r.timestamp !== null) {
      const p = parts(r.timestamp);
      const m = monthOf(p.year, p.month);
      let d = m.days.find((x) => x.day === p.day);
      if (!d) {
        d = { day: p.day, weekday: p.weekday, games: [] };
        m.days.push(d);
      }
      d.games.push(game);
    } else if (r.precision === "month" && r.year !== null && r.month !== null) {
      monthOf(r.year, r.month).undated.push(game);
    } else {
      later.push(game);
    }
  }
  const sorted = [...months.values()].sort((a, b) => a.key.localeCompare(b.key));
  for (const m of sorted) m.days.sort((a, b) => a.day - b.day);
  return { months: sorted, later };
}
