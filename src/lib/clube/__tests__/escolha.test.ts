import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";
import { pickCandidates } from "../escolha";

const g = (i: number, genre: string): GameSummary => ({ id: i, slug: `j${i}`, name: `J${i}`, coverUrl: null, year: 2020, rating: 85, genres: [genre], platformFamilies: ["pc"] });
const pool = [g(1, "RPG"), g(2, "RPG"), g(3, "Ação"), g(4, "Ação"), g(5, "Indie"), g(6, "Corrida"), g(7, "Puzzle"), g(8, "Puzzle")];

describe("pickCandidates", () => {
  it("o mesmo mês dá sempre os mesmos candidatos; meses diferentes variam", () => {
    const a = pickCandidates(pool, new Set(), "2027-01");
    expect(pickCandidates(pool, new Set(), "2027-01")).toEqual(a);
    const months = ["2027-02", "2027-03", "2027-04", "2027-05"].map((m) => pickCandidates(pool, new Set(), m).map((x) => x.slug).join());
    expect(new Set(months).size).toBeGreaterThan(1);
  });

  it("4 candidatos, de estilos diferentes, sem os já escolhidos", () => {
    const c = pickCandidates(pool, new Set(["j6"]), "2027-01");
    expect(c).toHaveLength(4);
    expect(new Set(c.map((x) => x.genres[0])).size).toBe(4);
    expect(c.map((x) => x.slug)).not.toContain("j6");
  });

  it("poucos estilos: completa com o que sobrar", () => {
    expect(pickCandidates([g(1, "RPG"), g(2, "RPG"), g(3, "RPG")], new Set(), "2027-01")).toHaveLength(3);
    expect(pickCandidates([], new Set(), "2027-01")).toEqual([]);
  });
});
