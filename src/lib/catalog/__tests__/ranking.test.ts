import { describe, expect, it } from "vitest";
import { baseFilters, rankByPopularity, recentCutoff } from "../ranking";

describe("recentCutoff", () => {
  it("é agora menos 365 dias, em segundos", () => {
    expect(recentCutoff(new Date("2026-12-21T00:00:00Z"))).toBe(Date.UTC(2025, 11, 21) / 1000);
  });
});

describe("rankByPopularity", () => {
  it("ordena pelo valor e descarta jogos sem valor", () => {
    const pop = new Map([
      [1, 5],
      [2, 9],
      [3, 7],
    ]);
    const games = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];
    expect(rankByPopularity(games, pop, 10).map((g) => g.id)).toEqual([2, 3, 1]);
  });

  it("respeita o limite", () => {
    const pop = new Map([
      [1, 5],
      [2, 9],
    ]);
    expect(rankByPopularity([{ id: 1 }, { id: 2 }], pop, 1).map((g) => g.id)).toEqual([2]);
  });
});

describe("baseFilters", () => {
  it("exclui adulto, tipos que não são jogo principal e versões", () => {
    expect(baseFilters()).toBe("themes != (42) & game_type = (0,8,9) & version_parent = null");
  });
});
