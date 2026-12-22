import { describe, expect, it } from "vitest";
import { FULL } from "@/app/jogo/__tests__/fixture";
import { compareHighlights, parseCompareSlugs, portugueseRank, portugueseText } from "../comparar";
import type { GameDetail, PlatformFamily } from "../types";

const FAMILIES: PlatformFamily[] = ["pc", "playstation", "xbox", "nintendo", "mobile"];
const make = (id: number, over: Partial<GameDetail> = {}): GameDetail => ({ ...FULL, id, slug: `j${id}`, ...over });
const platforms = (...on: PlatformFamily[]) => FAMILIES.map((family) => ({ family, available: on.includes(family), versions: [] }));
const ttb = (hastily: number | null) => ({ hastily, normally: null, completely: null, count: 10 });

describe("parseCompareSlugs", () => {
  it("separa, limpa, tira repetidos e limita a 3", () => {
    expect(parseCompareSlugs("a, b,,a,c,d")).toEqual(["a", "b", "c"]);
    expect(parseCompareSlugs(undefined)).toEqual([]);
    expect(parseCompareSlugs(["x,y", "z", "w"])).toEqual(["x", "y", "z"]);
  });
});

describe("portugueseRank", () => {
  it("segue a ordem áudio > legenda > interface > pt-PT > nenhum", () => {
    expect(portugueseRank({ kind: "pt-BR", interface: true, subtitles: true, audio: true })).toBe(4);
    expect(portugueseRank({ kind: "pt-BR", interface: true, subtitles: true, audio: false })).toBe(3);
    expect(portugueseRank({ kind: "pt-BR", interface: true, subtitles: false, audio: false })).toBe(2);
    expect(portugueseRank({ kind: "pt-PT", interface: true, subtitles: true, audio: true })).toBe(1);
    expect(portugueseRank({ kind: "none" })).toBe(0);
    expect(portugueseRank({ kind: "unknown" })).toBe(0);
  });

  it("texto curto do português", () => {
    expect(portugueseText({ kind: "pt-BR", interface: true, subtitles: true, audio: false })).toBe("Interface e legendas");
    expect(portugueseText({ kind: "pt-PT", interface: true, subtitles: false, audio: false })).toBe("Só pt-PT: interface");
    expect(portugueseText({ kind: "none" })).toBe("Sem português");
    expect(portugueseText({ kind: "unknown" })).toBe("Sem informação");
  });
});

describe("compareHighlights", () => {
  it("maior nota, com empate destacando todos e nota ausente nunca", () => {
    const h = compareHighlights([
      make(1, { ratings: { critics: { score: 90, count: 5 }, players: null } }),
      make(2, { ratings: { critics: { score: 90, count: 5 }, players: { score: 70, count: 3 } } }),
      make(3, { ratings: { critics: { score: 80, count: 5 }, players: null } }),
    ]);
    expect([...h.critics]).toEqual([1, 2]);
    expect([...h.players]).toEqual([2]);
  });

  it("menor tempo de história principal", () => {
    const h = compareHighlights([make(1, { timeToBeat: ttb(40 * 3600) }), make(2, { timeToBeat: ttb(20 * 3600) }), make(3, { timeToBeat: null })]);
    expect([...h.time]).toEqual([2]);
  });

  it("tempo 0 conta como ausente (não é destacado)", () => {
    const h = compareHighlights([make(1, { timeToBeat: ttb(0) }), make(2, { timeToBeat: ttb(20 * 3600) })]);
    expect([...h.time]).toEqual([2]);
  });

  it("mais plataformas entre as 5 famílias, com empates", () => {
    const h = compareHighlights([
      make(1, { platforms: platforms("pc", "xbox") }),
      make(2, { platforms: platforms("pc", "playstation") }),
      make(3, { platforms: platforms("pc") }),
    ]);
    expect([...h.platforms]).toEqual([1, 2]);
  });

  it("melhor português, e rank 0 nunca", () => {
    const h = compareHighlights([
      make(1, { portuguese: { kind: "pt-BR", interface: true, subtitles: true, audio: true } }),
      make(2, { portuguese: { kind: "pt-PT", interface: true, subtitles: true, audio: true } }),
    ]);
    expect([...h.portuguese]).toEqual([1]);
    const none = compareHighlights([make(1, { portuguese: { kind: "none" } }), make(2, { portuguese: { kind: "unknown" } })]);
    expect(none.portuguese.size).toBe(0);
  });
});
