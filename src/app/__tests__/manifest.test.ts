import { describe, it, expect } from "vitest";
import manifest from "../manifest";
import { isAppIconSize } from "../app-icon/[size]/route";

describe("manifest do app", () => {
  it("instala como SavePoint em tela cheia, com fundo escuro", () => {
    const m = manifest();
    expect(m).toMatchObject({
      name: "SavePoint",
      short_name: "SavePoint",
      display: "standalone",
      start_url: "/",
      lang: "pt-BR",
      background_color: "#09090b",
      theme_color: "#09090b",
    });
  });

  it("traz ícones PNG de 192 e 512", () => {
    expect(manifest().icons).toEqual([
      { src: "/app-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
    ]);
  });
});

describe("tamanhos de ícone", () => {
  it("aceita só 192 e 512", () => {
    expect(isAppIconSize("192")).toBe(true);
    expect(isAppIconSize("512")).toBe(true);
    expect(isAppIconSize("64")).toBe(false);
    expect(isAppIconSize("abc")).toBe(false);
  });
});
