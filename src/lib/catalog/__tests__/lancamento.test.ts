import { describe, expect, it } from "vitest";
import { allowedStatuses, isUnreleased } from "../lancamento";

const NOW = Date.UTC(2026, 11, 28);
const DAY = 86_400_000;

describe("jogo ainda não lançado", () => {
  it("pela data: futura não saiu; hoje ou antes já saiu", () => {
    expect(isUnreleased({ year: 2027, releaseDate: NOW + DAY }, NOW)).toBe(true);
    expect(isUnreleased({ year: 2026, releaseDate: NOW }, NOW)).toBe(false);
    expect(isUnreleased({ year: 2020, releaseDate: NOW - 900 * DAY }, NOW)).toBe(false);
  });

  it("sem data no IGDB (a definir) conta como não lançado", () => {
    expect(isUnreleased({ year: null, releaseDate: null }, NOW)).toBe(true);
  });

  it("item antigo, salvo antes da data existir: decide pelo ano", () => {
    expect(isUnreleased({ year: 2027 }, NOW)).toBe(true);
    expect(isUnreleased({ year: 2026 }, NOW)).toBe(false);
    expect(isUnreleased({ year: null }, NOW)).toBe(false);
  });

  it("não lançado só pode ir para Quero jogar e Lista de desejos", () => {
    expect(allowedStatuses({ year: null, releaseDate: null }, NOW)).toEqual(["quero", "desejo"]);
    expect(allowedStatuses({ year: 2020, releaseDate: NOW - DAY }, NOW)).toEqual(["quero", "jogando", "pausado", "desejo", "zerei"]);
  });
});
