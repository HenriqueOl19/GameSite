import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";

type Vistos = typeof import("../vistos");
let v: Vistos;

const game = (n: number): GameSummary => ({ id: n, slug: `j${n}`, name: `Jogo ${n}`, coverUrl: null, year: 2020, rating: 80, genres: ["RPG"], platformFamilies: ["pc"] });
const stored = () => JSON.parse(localStorage.getItem("gamesite:vistos") ?? "null");

beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  v = await import("../vistos");
});

describe("vistos recentemente", () => {
  it("o mais recente fica primeiro, sem repetir", () => {
    vi.spyOn(Date, "now").mockReturnValue(5);
    v.recordView(game(1));
    v.recordView(game(2));
    v.recordView(game(1));
    expect(stored()).toEqual({ v: 1, jogos: [{ ...game(1), viewedAt: 5 }, { ...game(2), viewedAt: 5 }] });
  });

  it("guarda no máximo 12", () => {
    for (let n = 1; n <= 15; n++) v.recordView(game(n));
    const jogos = v.recentStore.get() ?? [];
    expect(jogos).toHaveLength(12);
    expect(jogos[0].slug).toBe("j15");
    expect(jogos.at(-1)?.slug).toBe("j4");
  });

  it("limpar esvazia", () => {
    v.recordView(game(1));
    v.clearRecent();
    expect(v.recentStore.get()).toEqual([]);
  });

  it.each([["{x"], [JSON.stringify({ v: 2, jogos: [] })], [JSON.stringify({ v: 1, jogos: [{ name: "sem slug" }] })]])("dados inválidos (%s) contam como vazio", async (raw) => {
    localStorage.setItem("gamesite:vistos", raw);
    vi.resetModules();
    v = await import("../vistos");
    expect(v.recentStore.get()).toEqual([]);
  });
});
