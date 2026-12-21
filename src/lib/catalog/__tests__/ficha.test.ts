import { describe, expect, it } from "vitest";
import { mapClassInd, mapGameModes, mapPortuguese } from "../ficha";

const lang = (locale: string, type: number) => ({ language: { locale }, language_support_type: type });

describe("mapPortuguese", () => {
  it("pt-BR com interface e legendas", () => {
    expect(mapPortuguese({ language_supports: [lang("pt-BR", 3), lang("pt-BR", 2), lang("fr-FR", 1)] })).toEqual({
      kind: "pt-BR",
      interface: true,
      subtitles: true,
      audio: false,
    });
  });

  it("só português de Portugal", () => {
    expect(mapPortuguese({ language_supports: [lang("pt-PT", 1)] })).toEqual({
      kind: "pt-PT",
      interface: false,
      subtitles: false,
      audio: true,
    });
  });

  it("tem dados de idioma, mas nenhum em português", () => {
    expect(mapPortuguese({ language_supports: [lang("fr-FR", 3)] })).toEqual({ kind: "none" });
  });

  it("sem nenhum dado de idioma é 'sem informação', nunca 'sem português'", () => {
    expect(mapPortuguese({})).toEqual({ kind: "unknown" });
    expect(mapPortuguese({ language_supports: [] })).toEqual({ kind: "unknown" });
  });
});

describe("mapClassInd", () => {
  it("pega a classificação da ClassInd entre as de vários países", () => {
    expect(
      mapClassInd({
        age_ratings: [
          { organization: 1, rating_category: { rating: "M" } },
          { organization: 6, rating_category: { rating: "16" } },
        ],
      }),
    ).toBe("16");
  });

  it("sem ClassInd, ou com valor desconhecido, devolve null", () => {
    expect(mapClassInd({ age_ratings: [{ organization: 2, rating_category: { rating: "16" } }] })).toBeNull();
    expect(mapClassInd({ age_ratings: [{ organization: 6, rating_category: { rating: "AL" } }] })).toBeNull();
    expect(mapClassInd({ age_ratings: [{ organization: 6, rating_category: { rating: "X" } }] })).toBeNull();
    expect(mapClassInd({})).toBeNull();
  });
});

describe("mapGameModes", () => {
  it("mantém só os modos conhecidos, aceitando ids ou objetos", () => {
    expect(mapGameModes({ game_modes: [1, 3, 99] })).toEqual([1, 3]);
    expect(mapGameModes({ game_modes: [{ id: 1 }] })).toEqual([1]);
    expect(mapGameModes({})).toEqual([]);
  });
});
