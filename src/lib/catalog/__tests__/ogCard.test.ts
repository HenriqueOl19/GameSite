import { describe, it, expect } from "vitest";
import { ogCardData } from "../ogCard";

const BASE = {
  name: "Hades",
  coverUrl: "https://images.igdb.com/igdb/image/upload/t_cover_small/abc.jpg",
  year: 2020,
  ratings: { critics: { score: 87.6, count: 40 }, players: null },
};

describe("ogCardData", () => {
  it("sem jogo, não há cartão", () => {
    expect(ogCardData(null)).toBeNull();
  });

  it("monta título, capa grande, ano e nota arredondada", () => {
    expect(ogCardData(BASE)).toEqual({
      title: "Hades",
      cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/abc.jpg",
      year: 2020,
      score: 88,
    });
  });

  it("sem capa e sem nota, os campos ficam null", () => {
    const d = ogCardData({ ...BASE, coverUrl: null, ratings: { critics: null, players: null } });
    expect(d?.cover).toBeNull();
    expect(d?.score).toBeNull();
  });

  it("corta nomes longos em 60 caracteres com reticências", () => {
    const d = ogCardData({ ...BASE, name: "A".repeat(80) });
    expect(d?.title).toHaveLength(60);
    expect(d?.title.endsWith("…")).toBe(true);
  });
});
