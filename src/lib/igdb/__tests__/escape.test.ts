import { describe, expect, it } from "vitest";
import { escapeApicalypse } from "../escape";

describe("escapeApicalypse", () => {
  it("remove aspas e barras invertidas e corta espaços", () => {
    expect(escapeApicalypse(' souls"\\ ')).toBe("souls");
  });

  it("mantém o texto normal", () => {
    expect(escapeApicalypse("elden ring")).toBe("elden ring");
  });
});
