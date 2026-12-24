import { describe, expect, it } from "vitest";
import { clubDay, clubMonth, clubWeek, monthBounds, monthName, nextMonth, prevMonth, votingOpen, weekStart } from "../datas";

describe("datas do clube (fuso de Brasília)", () => {
  it("mês e dia em Brasília, não em UTC", () => {
    // 1º de fevereiro, 01:00 UTC = 31 de janeiro, 22:00 em Brasília.
    const t = Date.UTC(2027, 1, 1, 1);
    expect(clubMonth(t)).toBe("2027-01");
    expect(clubDay(t)).toBe(31);
  });

  it("vizinhos e nome do mês", () => {
    expect(nextMonth("2026-12")).toBe("2027-01");
    expect(prevMonth("2027-01")).toBe("2026-12");
    expect(monthName("2027-03")).toBe("março");
  });

  it("votação do dia 20 ao fim do mês", () => {
    expect(votingOpen(Date.UTC(2027, 0, 19, 15))).toBe(false);
    expect(votingOpen(Date.UTC(2027, 0, 20, 15))).toBe(true);
  });

  it("semanas: 1–7, 8–14, 15–21, 22 em diante", () => {
    const at = (d: number) => Date.UTC(2027, 0, d, 15);
    expect([1, 7, 8, 15, 22, 31].map((d) => clubWeek(at(d)))).toEqual([1, 1, 2, 3, 4, 4]);
    expect(weekStart("2027-01", 2)).toBe(8);
  });

  it("limites do mês em ms, meia-noite de Brasília", () => {
    const [start, end] = monthBounds("2027-01");
    expect(start).toBe(Date.UTC(2027, 0, 1, 3));
    expect(end).toBe(Date.UTC(2027, 1, 1, 3));
  });
});
