import { describe, expect, it } from "vitest";
import { normalizeName, rankTextResults } from "../buscaTexto";

const g = (id: number, name: string, total_rating_count?: number) => ({ id, name, ...(total_rating_count !== undefined ? { total_rating_count } : {}) });

describe("normalizeName", () => {
  it("minúsculas, sem acento e sem pontuação", () => {
    expect(normalizeName("Pokémon: Red-Blue!")).toBe("pokemon red blue");
  });
});

describe("rankTextResults", () => {
  it("pedaço de palavra: os achados por 'nome contém' entram, os mais populares primeiro", () => {
    const r = rankTextResults("zeld", [], [g(1, "The Legend of Zelda: Ocarina of Time", 900), g(2, "The Legend of Zelda: Breath of the Wild", 2000)]);
    expect(r.map((x) => x.id)).toEqual([2, 1]);
  });

  it("o famoso vem antes do obscuro de mesmo nome", () => {
    const search = [g(10, "Hollow", 3), g(11, "Hollow Mire")];
    const contains = [g(12, "Hollow Knight", 3000), g(13, "Hollow Knight: Silksong", 800)];
    expect(rankTextResults("hollow", search, contains).map((x) => x.id)).toEqual([12, 13, 10, 11]);
  });

  it("apelidos que só a busca do IGDB acha continuam aparecendo, à frente de texto no meio de palavra", () => {
    const search = [g(1, "Grand Theft Auto: San Andreas", 2500)];
    const contains = [g(2, "Ragtag", 40), g(3, "Krillion GTA", 0)];
    expect(rankTextResults("gta", search, contains).map((x) => x.id)).toEqual([1, 3, 2]);
  });

  it("sem repetir o mesmo jogo e respeitando o limite", () => {
    const r = rankTextResults("witcher", [g(1, "The Witcher 3", 5000), g(2, "The Witcher", 900)], [g(1, "The Witcher 3", 5000), g(3, "The Witcher 2", 1200)], 2);
    expect(r.map((x) => x.id)).toEqual([1, 3]);
  });

  it("mais de uma palavra, a última pela metade", () => {
    const r = rankTextResults("red de", [g(5, "Pokémon Mystery Dungeon: Red Rescue Team", 300)], [g(6, "Red Dead Redemption 2", 4000)]);
    expect(r[0].id).toBe(6);
  });
});
