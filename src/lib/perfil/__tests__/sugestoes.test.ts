import { describe, expect, it } from "vitest";
import { EMPTY_GOSTO } from "../gosto";
import { avoids, likedGenreIds, mergeWeights, tasteWeights } from "../sugestoes";

const game = (genres: string[]) => ({ id: 1, slug: "j", name: "J", coverUrl: null, year: 2020, rating: 80, genres, platformFamilies: [] });

describe("sugestões pelo gosto", () => {
  it("estilos de gênero viram pesos: curtidos para cima, dispensados para baixo", () => {
    const g = { ...EMPTY_GOSTO, gosta: ["rpg", "soulslike"], evita: ["esporte"] };
    // soulslike não é gênero do IGDB, então não entra nos pesos por gênero.
    expect(tasteWeights(g)).toEqual({ RPG: 3, Esporte: -4 });
  });

  it("soma os pesos do perfil com os aprendidos no Match", () => {
    expect(mergeWeights({ RPG: 3, Esporte: -4 }, { RPG: 2, Corrida: 1 })).toEqual({ RPG: 5, Esporte: -4, Corrida: 1 });
  });

  it("um jogo de estilo dispensado sai das sugestões", () => {
    const g = { ...EMPTY_GOSTO, evita: ["esporte"] };
    expect(avoids(g, game(["Esporte", "Simulador"]))).toBe(true);
    expect(avoids(g, game(["RPG"]))).toBe(false);
    expect(avoids(EMPTY_GOSTO, game(["Esporte"]))).toBe(false);
  });

  it("ids do IGDB dos gêneros curtidos", () => {
    expect(likedGenreIds(["rpg", "soulslike", "corrida", "x"])).toEqual([12, 10]);
  });
});
