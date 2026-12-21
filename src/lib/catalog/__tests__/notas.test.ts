import { describe, expect, it } from "vitest";
import { FULL } from "@/app/jogo/__tests__/fixture";
import { comparisonRows, ratingGap, ratingVerdict, reviewLinks } from "../notas";
import type { GameSummary } from "../types";

const g = (id: number, name: string, rating: number | null): GameSummary => ({
  id,
  slug: `s${id}`,
  name,
  coverUrl: null,
  year: 2020,
  rating,
  genres: [],
  platformFamilies: [],
});

describe("ratingVerdict", () => {
  it("faixas nos limites", () => {
    expect(ratingVerdict(90)).toBe("Aclamado");
    expect(ratingVerdict(89)).toBe("Bem avaliado");
    expect(ratingVerdict(75)).toBe("Bem avaliado");
    expect(ratingVerdict(74)).toBe("Misto");
    expect(ratingVerdict(50)).toBe("Misto");
    expect(ratingVerdict(49)).toBe("Mal avaliado");
  });
});

describe("ratingGap", () => {
  const r = (c: number | null, p: number | null) => ({
    critics: c === null ? null : { score: c, count: 1 },
    players: p === null ? null : { score: p, count: 1 },
  });
  it("concordam até 5 pontos", () => {
    expect(ratingGap(r(90, 85))).toBe("Crítica e jogadores concordam");
  });
  it("quem gostou mais", () => {
    expect(ratingGap(r(90, 70))).toBe("A crítica gostou mais (+20 pontos)");
    expect(ratingGap(r(60, 81))).toBe("Os jogadores gostaram mais (+21 pontos)");
  });
  it("sem as duas notas, nada", () => {
    expect(ratingGap(r(90, null))).toBeNull();
    expect(ratingGap(r(null, null))).toBeNull();
  });
});

describe("comparisonRows", () => {
  it("junta franquia e estúdio sem repetir, ordena, marca o atual e limita a 10", () => {
    const franchise = [g(2, "B", 80), g(3, "C", null), g(4, "D", 99)];
    const studio = [g(2, "B", 80), ...Array.from({ length: 12 }, (_, i) => g(10 + i, `E${i}`, 50 + i))];
    const rows = comparisonRows({ ...FULL, franchiseGames: franchise, studioGames: studio });
    expect(rows).toHaveLength(10);
    expect(rows.filter((x) => x.id === 2)).toHaveLength(1);
    expect(rows.some((x) => x.id === 3)).toBe(false);
    expect(rows[0]).toMatchObject({ id: 4, rating: 99, current: false });
    expect(rows[1]).toMatchObject({ id: FULL.id, rating: 94, current: true });
    expect(rows.map((x) => x.rating)).toEqual([...rows.map((x) => x.rating)].sort((a, b) => b - a));
  });

  it("sem outros jogos com nota, vazio", () => {
    expect(comparisonRows({ ...FULL, franchiseGames: [g(3, "C", null)] })).toEqual([]);
  });
});

describe("reviewLinks", () => {
  it("crítica no OpenCritic e jogadores na Steam quando há Steam", () => {
    const links = reviewLinks({
      ...FULL,
      name: "Pokémon Legends: Z-A",
      stores: [{ store: "steam", label: "Steam", url: "https://store.steampowered.com/app/1245620" }],
    });
    expect(links).toEqual([
      { label: "Análises da crítica no OpenCritic", url: "https://opencritic.com/search?criteria=Pok%C3%A9mon%20Legends%3A%20Z-A" },
      { label: "Avaliações de jogadores na Steam", url: "https://store.steampowered.com/app/1245620#app_reviews_hash" },
    ]);
  });

  it("sem Steam, jogadores no Metacritic", () => {
    expect(reviewLinks({ ...FULL, stores: [] })[1]).toEqual({
      label: "Avaliações de jogadores no Metacritic",
      url: "https://www.metacritic.com/search/Elden%20Ring/",
    });
  });
});
