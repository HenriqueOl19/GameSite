import { describe, expect, it } from "vitest";
import { previewDescription } from "../preview";

describe("previewDescription", () => {
  it("corta texto longo em até 200 caracteres, na última palavra inteira, com reticências", () => {
    const long = Array.from({ length: 60 }, (_, i) => `palavra${i}`).join(" ");
    const out = previewDescription(long, "Elden Ring");
    expect(out.length).toBeLessThanOrEqual(200);
    expect(out.endsWith("…")).toBe(true);
    const body = out.slice(0, -1);
    expect(long.startsWith(body)).toBe(true);
    expect(long[body.length]).toBe(" ");
  });

  it("texto curto fica igual", () => {
    expect(previewDescription("Um jogo curto.", "X")).toBe("Um jogo curto.");
  });

  it("sem resumo, usa a frase padrão", () => {
    expect(previewDescription(null, "Elden Ring")).toBe("Veja notas, plataformas e onde jogar Elden Ring no SavePoint.");
  });
});
