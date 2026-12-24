import { describe, expect, it } from "vitest";
import type { UpcomingGame } from "../catalog";
import { groupCalendar } from "../calendario";
import type { ReleaseInfo } from "../types";

const rel = (iso: string | null, precision: ReleaseInfo["precision"], extra: Partial<ReleaseInfo> = {}): ReleaseInfo => {
  const ts = iso ? Date.parse(iso) / 1000 : null;
  const d = iso ? new Date(Date.parse(iso) - 3 * 3_600_000) : null;
  return { timestamp: ts, year: d ? d.getUTCFullYear() : null, month: d ? d.getUTCMonth() + 1 : null, quarter: null, precision, ...extra };
};
const g = (slug: string, release: ReleaseInfo): UpcomingGame => ({ id: slug.length, slug, name: slug.toUpperCase(), coverUrl: null, year: release.year, rating: null, genres: [], platformFamilies: [], release });

describe("groupCalendar", () => {
  it("agrupa por mês e dia no fuso de Brasília, em ordem", () => {
    const cal = groupCalendar([
      g("b", rel("2027-01-15T12:00:00Z", "day")),
      g("a", rel("2027-01-08T02:00:00Z", "day")), // 7/1 às 23h em Brasília
      g("c", rel("2027-01-15T20:00:00Z", "day")),
      g("d", rel("2027-02-03T12:00:00Z", "day")),
    ]);
    expect(cal.months.map((m) => [m.key, m.label])).toEqual([["2027-01", "Janeiro de 2027"], ["2027-02", "Fevereiro de 2027"]]);
    expect(cal.months[0].days.map((d) => [d.day, d.weekday, d.games.map((x) => x.slug)])).toEqual([
      [7, "qui", ["a"]],
      [15, "sex", ["b", "c"]],
    ]);
    expect(cal.later).toEqual([]);
  });

  it("mês sem dia vai para o fim do mês; trimestre, ano e sem data vão para 'Mais para frente'", () => {
    const cal = groupCalendar([
      g("m", rel("2027-03-31T12:00:00Z", "month")),
      g("q", rel("2027-06-30T12:00:00Z", "quarter", { quarter: 2 })),
      g("y", rel("2027-12-31T12:00:00Z", "year")),
      g("t", rel(null, "tbd")),
      g("d", rel("2027-03-02T12:00:00Z", "day")),
    ]);
    expect(cal.months).toHaveLength(1);
    expect(cal.months[0].days.map((d) => d.day)).toEqual([2]);
    expect(cal.months[0].undated.map((x) => x.slug)).toEqual(["m"]);
    expect(cal.later.map((x) => x.slug)).toEqual(["q", "y", "t"]);
  });

  it("um mês só com jogos sem dia também aparece", () => {
    const cal = groupCalendar([g("m", rel("2027-04-30T12:00:00Z", "month"))]);
    expect(cal.months.map((m) => [m.key, m.days.length, m.undated.length])).toEqual([["2027-04", 0, 1]]);
  });
});
