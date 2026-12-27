import { describe, expect, it } from "vitest";
import { planVacation, remainingSeconds } from "../ferias";

const H = 3600;
const item = (slug: string, seconds: number | null) => ({ slug, name: slug.toUpperCase(), coverUrl: null, seconds });

describe("calculadora de férias", () => {
  it("encaixa os jogos na ordem, com o dia em que começa e termina cada um", () => {
    const plan = planVacation([item("a", 6 * H), item("b", 3 * H), item("c", 10 * H)], 5, 3);
    expect(plan.budget).toBe(15 * H);
    expect(plan.scheduled.map((s) => [s.item.slug, s.startDay, s.endDay])).toEqual([
      ["a", 1, 2],
      ["b", 3, 3],
    ]);
    expect(plan.partial).toMatchObject({ item: { slug: "c" }, startDay: 4, progress: 0.6 });
    expect(plan.leftover).toBe(0);
  });

  it("tudo cabe: sobra tempo e não há jogo pela metade", () => {
    const plan = planVacation([item("a", 2 * H)], 2, 2);
    expect(plan.partial).toBeNull();
    expect(plan.leftover).toBe(2 * H);
  });

  it("jogos sem tempo conhecido ou sem fim ficam de fora, listados à parte", () => {
    const plan = planVacation([item("sem", null), item("mmo", 500 * H), item("a", H)], 1, 2);
    expect(plan.scheduled.map((s) => s.item.slug)).toEqual(["a"]);
    expect(plan.skipped.map((s) => [s.item.slug, s.reason])).toEqual([
      ["sem", "sem-tempo"],
      ["mmo", "sem-fim"],
    ]);
  });

  it("um jogo que termina exatamente no fim de um dia não invade o seguinte", () => {
    const plan = planVacation([item("a", 4 * H), item("b", 2 * H)], 3, 2);
    expect(plan.scheduled.map((s) => [s.startDay, s.endDay])).toEqual([
      [1, 2],
      [3, 3],
    ]);
  });

  it("desconta o que já foi jogado na Steam (sem ficar abaixo de 1 hora)", () => {
    expect(remainingSeconds(20 * H, 600)).toBe(10 * H);
    expect(remainingSeconds(20 * H, 6000)).toBe(H);
    expect(remainingSeconds(20 * H, undefined)).toBe(20 * H);
    expect(remainingSeconds(null, 60)).toBeNull();
  });

  it("tempo acabou certinho: o próximo não aparece como começado", () => {
    const plan = planVacation([item("a", 4 * H), item("b", 2 * H)], 2, 2);
    expect(plan.scheduled.map((s) => s.item.slug)).toEqual(["a"]);
    expect(plan.partial).toBeNull();
    expect(plan.leftover).toBe(0);
  });
});
