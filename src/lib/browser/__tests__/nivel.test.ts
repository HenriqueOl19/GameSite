import { describe, expect, it } from "vitest";
import type { ListItem } from "../lista";
import { playerLevel } from "../nivel";

const it_ = (status: ListItem["status"]): ListItem => ({
  id: Math.random(), slug: String(Math.random()), name: "x", coverUrl: null, year: 2020, rating: null, genres: [], platformFamilies: [], status, addedAt: 1,
});

describe("nível do jogador", () => {
  it("sem zerados: nível 1, faltam 3", () => {
    expect(playerLevel([it_("quero"), it_("jogando")])).toEqual({ level: 1, finished: 0, progress: 0, perLevel: 3, toNext: 3 });
  });
  it("cada 3 zerados sobe um nível", () => {
    const items = Array.from({ length: 7 }, () => it_("zerei"));
    expect(playerLevel(items)).toEqual({ level: 3, finished: 7, progress: 1, perLevel: 3, toNext: 2 });
  });
});
