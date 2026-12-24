import { describe, expect, it } from "vitest";
import { parseGoals, validGoal, validYear } from "../validar";

describe("validar metas", () => {
  it("ano e meta em faixas razoáveis", () => {
    expect(validYear(2026)).toBe(true);
    expect(validYear(1999)).toBe(false);
    expect(validYear(2026.5)).toBe(false);
    expect(validGoal(1)).toBe(true);
    expect(validGoal(365)).toBe(true);
    expect(validGoal(0)).toBe(false);
    expect(validGoal(366)).toBe(false);
  });

  it("parseGoals descarta o que não vale", () => {
    expect(parseGoals({ 2026: 24, 1990: 5, 2027: 0, x: 3, 2028: "7" })).toEqual({ 2026: 24 });
    expect(parseGoals(null)).toEqual({});
  });
});
