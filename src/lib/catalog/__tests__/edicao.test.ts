import { describe, expect, it } from "vitest";
import { pickGameOfWeek, weeklyEdition } from "../edicao";

const g = (id: number, rating: number | null) => ({ id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, year: 2026, rating, genres: [], platformFamilies: [] });

describe("edição da semana", () => {
  it("numera pela semana do ano (segunda a domingo, horário de Brasília)", () => {
    const e = weeklyEdition(new Date("2026-12-27T15:00:00Z"));
    expect(e.number).toBe(52);
    expect(e.label).toBe("Semana de 21 a 27 de dezembro de 2026");
  });
  it("semana que cruza o mês e o ano", () => {
    expect(weeklyEdition(new Date("2026-12-30T12:00:00Z")).label).toBe("Semana de 28 de dezembro de 2026 a 3 de janeiro de 2027");
    expect(weeklyEdition(new Date("2026-03-02T12:00:00Z")).label).toBe("Semana de 2 a 8 de março de 2026");
    expect(weeklyEdition(new Date("2026-04-29T12:00:00Z")).label).toBe("Semana de 27 de abril a 3 de maio de 2026");
  });
  it("domingo à noite em Brasília ainda é a mesma semana", () => {
    expect(weeklyEdition(new Date("2026-12-28T02:00:00Z")).number).toBe(52);
  });
});

describe("jogo da semana automático", () => {
  it("a maior nota entre os em alta; empate fica com o mais bem colocado", () => {
    expect(pickGameOfWeek([g(1, 80), g(2, 93), g(3, 93), g(4, null)])?.id).toBe(2);
  });
  it("sem nenhuma nota, fica com o primeiro do ranking; sem jogos, nada", () => {
    expect(pickGameOfWeek([g(5, null), g(6, null)])?.id).toBe(5);
    expect(pickGameOfWeek([])).toBeNull();
  });
});
