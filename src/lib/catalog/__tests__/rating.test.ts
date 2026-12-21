import { describe, expect, it } from "vitest";
import { ratingTone } from "../rating";

describe("ratingTone", () => {
  it("verde a partir de 75, amarelo de 50 a 74, vermelho abaixo de 50", () => {
    expect(ratingTone(75)).toBe("high");
    expect(ratingTone(100)).toBe("high");
    expect(ratingTone(74)).toBe("mid");
    expect(ratingTone(50)).toBe("mid");
    expect(ratingTone(49)).toBe("low");
    expect(ratingTone(0)).toBe("low");
  });

  it("sem nota não tem cor", () => {
    expect(ratingTone(null)).toBeNull();
  });
});
