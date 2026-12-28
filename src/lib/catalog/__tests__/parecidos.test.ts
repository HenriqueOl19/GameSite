import { describe, expect, it } from "vitest";
import { sharedGenres, similarIntro } from "../parecidos";

describe("jogos parecidos", () => {
  it("gêneros em comum, na ordem do jogo de origem, até 3", () => {
    expect(sharedGenres(["RPG", "Aventura", "Indie", "Tiro"], ["Tiro", "Indie", "RPG", "Aventura"])).toEqual(["RPG", "Aventura", "Indie"]);
    expect(sharedGenres(["RPG"], ["Corrida"])).toEqual([]);
  });

  it("texto de abertura com ano e estilos, e sem eles quando faltam", () => {
    expect(similarIntro({ name: "Hades", year: 2020, genres: ["RPG", "Indie"] }, 8)).toBe(
      "Curtiu Hades (2020)? Separamos 8 jogos com a mesma pegada de RPG e Indie, com nota, o que eles têm em comum e o preço de hoje nas lojas brasileiras.",
    );
    expect(similarIntro({ name: "X", year: null, genres: [] }, 1)).toBe(
      "Curtiu X? Separamos 1 jogo com a mesma pegada, com nota, o que eles têm em comum e o preço de hoje nas lojas brasileiras.",
    );
  });
});
