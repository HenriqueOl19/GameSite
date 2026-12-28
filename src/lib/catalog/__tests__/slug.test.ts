import { describe, expect, it } from "vitest";
import { isGameSlug } from "../slug";
import { decodeListLink, encodeListLink } from "../listaLink";
import { cleanGame } from "@/lib/conta/itens";
import { validSlug } from "@/lib/forum/publicar";

describe("slug de jogo", () => {
  it("aceita os slugs do IGDB, inclusive os repetidos com --", () => {
    for (const s of ["hades", "elden-ring", "hades--1", "god-of-war--2", "a"]) expect(isGameSlug(s)).toBe(true);
  });

  it("recusa o que não é slug", () => {
    for (const s of ["", "-hades", "hades-", "Hades", "hades_1", "../x", "a b", "x".repeat(121), 5, null]) expect(isGameSlug(s)).toBe(false);
  });

  it("jogos com -- passam pela conta, pelo link da lista e pelo fórum", () => {
    expect(cleanGame({ id: 1, slug: "hades--1", name: "Hades", coverUrl: null, year: 2020, rating: null, genres: [], platformFamilies: [] })).not.toBeNull();
    expect(decodeListLink(encodeListLink([{ slug: "hades--1", status: "desejo" }]))).toEqual([{ slug: "hades--1", status: "desejo" }]);
    expect(validSlug("hades--1")).toBe(true);
  });
});
