import { describe, expect, it } from "vitest";
import { findStyle, getStyle, HOME_STYLE_SLUGS, searchStyles, STYLES, styleWhereClause } from "../styles";

describe("STYLES", () => {
  it("não tem slugs repetidos e todo estilo tem nome", () => {
    const slugs = STYLES.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of STYLES) expect(s.name.trim()).not.toBe("");
  });

  it("slugs são seguros para URL (sem acento nem espaço)", () => {
    for (const s of STYLES) expect(s.slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("não inclui o tema Erotic", () => {
    expect(findStyle("theme", 42)).toBeUndefined();
  });

  it("inclui todos os gêneros e temas conferidos no IGDB", () => {
    const genres = [2, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 24, 25, 26, 30, 31, 32, 33, 34, 35, 36];
    const themes = [1, 17, 18, 19, 20, 21, 22, 23, 27, 28, 31, 32, 33, 34, 35, 38, 39, 40, 41, 43, 44];
    for (const id of genres) expect(findStyle("genre", id), `gênero ${id}`).toBeDefined();
    for (const id of themes) expect(findStyle("theme", id), `tema ${id}`).toBeDefined();
  });

  it("tem entre 10 e 20 palavras-chave curadas", () => {
    const n = STYLES.filter((s) => s.source === "keyword").length;
    expect(n).toBeGreaterThanOrEqual(10);
    expect(n).toBeLessThanOrEqual(20);
  });

  it("todo estilo da página inicial existe e tem descrição", () => {
    for (const slug of HOME_STYLE_SLUGS) {
      const s = getStyle(slug);
      expect(s, slug).toBeDefined();
      expect(s!.description, slug).toBeTruthy();
    }
  });
});

describe("searchStyles", () => {
  it("ignora acentos e maiúsculas", () => {
    expect(searchStyles("acao").map((s) => s.name)).toContain("Ação");
    expect(searchStyles("SOULS").map((s) => s.slug)).toContain("soulslike");
  });

  it("casa com o começo de qualquer palavra do nome", () => {
    expect(searchStyles("aberto").map((s) => s.slug)).toContain("mundo-aberto");
  });

  it("termo com menos de 2 letras não devolve nada", () => {
    expect(searchStyles("a")).toEqual([]);
    expect(searchStyles("")).toEqual([]);
    expect(searchStyles("  ")).toEqual([]);
  });

  it("respeita o limite", () => {
    expect(searchStyles("ro", 2).length).toBeLessThanOrEqual(2);
  });
});

describe("styleWhereClause", () => {
  it("usa o campo certo para cada origem", () => {
    expect(styleWhereClause({ slug: "rpg", name: "RPG", source: "genre", igdbId: 12 })).toBe("genres = (12)");
    expect(styleWhereClause({ slug: "m", name: "M", source: "theme", igdbId: 38 })).toBe("themes = (38)");
    expect(styleWhereClause({ slug: "s", name: "S", source: "keyword", igdbId: 17326 })).toBe("keywords = (17326)");
  });
});
