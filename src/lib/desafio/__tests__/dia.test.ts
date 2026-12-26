import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";
import { challengeDay, isRightGuess, isDay, MAX_TRIES, PIXELS, pickDaily, puzzleNumber } from "../dia";

const g = (id: number, name = `Jogo ${id}`, slug = `j${id}`): GameSummary => ({ id, slug, name, coverUrl: `https://img/${id}.jpg`, year: 2000 + id, rating: 90, genres: ["RPG"], platformFamilies: [] });
const POOL = Array.from({ length: 50 }, (_, i) => g(i + 1));

describe("dia do desafio", () => {
  it("troca à meia-noite de Brasília", () => {
    expect(challengeDay(Date.UTC(2026, 11, 27, 2, 59))).toBe("2026-12-26");
    expect(challengeDay(Date.UTC(2026, 11, 27, 3, 0))).toBe("2026-12-27");
  });

  it("número do desafio conta desde o primeiro dia", () => {
    expect(puzzleNumber("2026-12-26")).toBe(1);
    expect(puzzleNumber("2027-01-01")).toBe(7);
  });

  it("valida o formato do dia", () => {
    expect(isDay("2026-12-26")).toBe(true);
    expect(isDay("2026-13-01")).toBe(false);
    expect(isDay("ontem")).toBe(false);
  });
});

describe("jogo do dia", () => {
  it("o mesmo para todo mundo no mesmo dia, e não depende da ordem do baralho", () => {
    const a = pickDaily(POOL, "2026-12-26");
    expect(pickDaily([...POOL].reverse(), "2026-12-26")).toEqual(a);
  });

  it("muda de um dia para o outro e não repete numa semana", () => {
    const week = ["2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01"].map((d) => pickDaily(POOL, d)!.id);
    expect(new Set(week).size).toBe(7);
  });

  it("baralho vazio: null", () => {
    expect(pickDaily([], "2026-12-26")).toBeNull();
  });
});

describe("palpite", () => {
  it("acerta pelo slug ou pelo mesmo nome (ignorando acento, caixa e pontuação)", () => {
    const answer = g(1, "Pokémon: Red", "pokemon-red");
    expect(isRightGuess(answer, { slug: "pokemon-red", name: "x" })).toBe(true);
    expect(isRightGuess(answer, { slug: "outro", name: "pokemon red" })).toBe(true);
    expect(isRightGuess(answer, { slug: "pokemon-blue", name: "Pokémon: Blue" })).toBe(false);
  });

  it("6 tentativas, a imagem fica mais nítida a cada uma", () => {
    expect(MAX_TRIES).toBe(6);
    expect(PIXELS).toHaveLength(MAX_TRIES);
    expect([...PIXELS].sort((a, b) => a - b)).toEqual(PIXELS);
  });
});
