import { describe, expect, it } from "vitest";
import { CONSOLES_COOKIE, consolesCookieValue, parseConsolesCookie, platformsWhere, resolvePlatforms } from "../consoles";

describe("platformsWhere: condição do IGDB para os consoles escolhidos", () => {
  it("nenhum console: sem condição (todos os jogos)", () => {
    expect(platformsWhere([])).toBe("");
  });

  it("um console: a condição dele", () => {
    expect(platformsWhere(["pc"])).toBe("platforms = (6,14,3)");
  });

  it("vários: basta estar em um deles", () => {
    expect(platformsWhere(["pc", "nintendo"])).toBe("(platforms = (6,14,3) | platforms.platform_family = 5)");
  });
});

describe("cookie dos consoles (para o servidor já montar a página filtrada)", () => {
  it("vai e volta, na ordem do site e sem repetir", () => {
    expect(CONSOLES_COOKIE).toBe("gamesite-consoles");
    expect(consolesCookieValue(["nintendo", "pc", "nintendo"])).toBe("pc.nintendo");
    expect(parseConsolesCookie("pc.nintendo")).toEqual(["pc", "nintendo"]);
  });

  it("valor estranho vira lista vazia", () => {
    expect(parseConsolesCookie(undefined)).toEqual([]);
    expect(parseConsolesCookie("xbox.<script>.ps9")).toEqual(["xbox"]);
  });
});

describe("resolvePlatforms: qual filtro vale na página", () => {
  it("sem nada no endereço, valem os consoles da pessoa", () => {
    expect(resolvePlatforms(undefined, ["playstation", "nintendo"])).toEqual({ families: ["playstation", "nintendo"], active: "meus" });
  });

  it("sem consoles escolhidos, mostra todos", () => {
    expect(resolvePlatforms(undefined, [])).toEqual({ families: [], active: "todas" });
  });

  it("?plataforma=todas mostra todos mesmo com consoles escolhidos", () => {
    expect(resolvePlatforms("todas", ["playstation"])).toEqual({ families: [], active: "todas" });
  });

  it("uma plataforma no endereço vale sozinha", () => {
    expect(resolvePlatforms("xbox", ["playstation"])).toEqual({ families: ["xbox"], active: "xbox" });
  });

  it("plataforma desconhecida no endereço cai no padrão", () => {
    expect(resolvePlatforms("atari", ["pc"])).toEqual({ families: ["pc"], active: "meus" });
  });
});
