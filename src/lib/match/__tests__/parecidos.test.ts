import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";
import { rankSimilar, similarReason } from "../parecidos";

const g = (slug: string, rating: number | null = 80, platformFamilies: GameSummary["platformFamilies"] = ["pc"]): GameSummary => ({ id: slug.length, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating, genres: [], platformFamilies });

describe("jogos parecidos do Match", () => {
  it("quem aparece como parecido de mais jogos curtidos vem primeiro; empate pela nota", () => {
    const out = rankSimilar([
      { source: "Hades", similar: [g("dead-cells", 85), g("bastion", 80)] },
      { source: "Celeste", similar: [g("dead-cells", 85), g("ori", 90)] },
    ], { exclude: new Set() });
    expect(out.map((r) => r.game.slug)).toEqual(["dead-cells", "ori", "bastion"]);
    expect(out[0].because).toEqual(["Hades", "Celeste"]);
  });

  it("tira o que já está na lista, foi visto ou foi curtido", () => {
    const out = rankSimilar([{ source: "Hades", similar: [g("hades"), g("celeste"), g("ori")] }], { exclude: new Set(["hades", "celeste"]) });
    expect(out.map((r) => r.game.slug)).toEqual(["ori"]);
  });

  it("com consoles marcados, só jogos que saem neles", () => {
    const out = rankSimilar([{ source: "Hades", similar: [g("so-pc", 90, ["pc"]), g("ps", 80, ["playstation"])] }], { exclude: new Set(), platforms: ["playstation"] });
    expect(out.map((r) => r.game.slug)).toEqual(["ps"]);
  });

  it("respeita o limite", () => {
    const many = Array.from({ length: 30 }, (_, i) => g(`j${i}`));
    expect(rankSimilar([{ source: "A", similar: many }], { exclude: new Set(), limit: 12 })).toHaveLength(12);
  });

  it("o motivo cita até dois jogos", () => {
    expect(similarReason(["Hades"])).toBe("Parecido com Hades");
    expect(similarReason(["Hades", "Celeste"])).toBe("Parecido com Hades e Celeste");
    expect(similarReason(["Hades", "Celeste", "Ori"])).toBe("Parecido com Hades, Celeste e mais 1");
  });
});
