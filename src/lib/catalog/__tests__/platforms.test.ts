import { describe, expect, it } from "vitest";
import { mapPlatforms, platformFamiliesOf , parsePlatform, platformSlug, platformWhere } from "../platforms";

const ELDEN_RING = {
  platforms: [
    { id: 169, abbreviation: "Series X|S", name: "Xbox Series X|S", platform_family: 2 },
    { id: 48, abbreviation: "PS4", name: "PlayStation 4", platform_family: 1 },
    { id: 508, abbreviation: "Switch 2", name: "Nintendo Switch 2", platform_family: 5 },
    { id: 6, abbreviation: "PC", name: "PC (Microsoft Windows)" },
    { id: 167, abbreviation: "PS5", name: "PlayStation 5", platform_family: 1 },
    { id: 49, abbreviation: "XONE", name: "Xbox One", platform_family: 2 },
  ],
};

describe("mapPlatforms", () => {
  it("agrupa nas 5 famílias, na ordem fixa, com as versões", () => {
    expect(mapPlatforms(ELDEN_RING)).toEqual({
      platforms: [
        { family: "pc", available: true, versions: ["Windows"] },
        { family: "playstation", available: true, versions: ["PS4", "PS5"] },
        { family: "xbox", available: true, versions: ["Series X|S", "XONE"] },
        { family: "nintendo", available: true, versions: ["Switch 2"] },
        { family: "mobile", available: false, versions: [] },
      ],
      otherPlatforms: [],
    });
  });

  it("PC e celular usam nomes próprios e não repetem versões", () => {
    const { platforms } = mapPlatforms({
      platforms: [{ id: 6 }, { id: 14 }, { id: 3 }, { id: 34 }, { id: 39 }, { id: 6 }],
    });
    expect(platforms[0]).toEqual({ family: "pc", available: true, versions: ["Windows", "Mac", "Linux"] });
    expect(platforms[4]).toEqual({ family: "mobile", available: true, versions: ["Android", "iOS"] });
  });

  it("plataformas fora das 5 famílias vão para Também em, com o nome do IGDB", () => {
    const result = mapPlatforms({ platforms: [{ id: 29, name: "Sega Mega Drive/Genesis", platform_family: 3 }] });
    expect(result.otherPlatforms).toEqual(["Sega Mega Drive/Genesis"]);
    expect(result.platforms.every((p) => !p.available)).toBe(true);
  });

  it("sem plataformas, tudo indisponível", () => {
    const result = mapPlatforms({});
    expect(result.platforms).toHaveLength(5);
    expect(result.otherPlatforms).toEqual([]);
  });
});

describe("platformFamiliesOf", () => {
  it("dados resumidos (só id e família, sem nome da versão) também contam os consoles", () => {
    const raw = { platforms: [{ id: 167, platform_family: 1 }, { id: 169, platform_family: 2 }, { id: 6 }] };
    expect(platformFamiliesOf(raw)).toEqual(["pc", "playstation", "xbox"]);
  });

  it("devolve só as famílias disponíveis, na ordem", () => {
    expect(platformFamiliesOf(ELDEN_RING)).toEqual(["pc", "playstation", "xbox", "nintendo"]);
    expect(platformFamiliesOf({})).toEqual([]);
  });
});

describe("filtro por plataforma", () => {
  it("lê o valor da URL", () => {
    expect(parsePlatform("playstation")).toBe("playstation");
    expect(parsePlatform("celular")).toBe("mobile");
    expect(parsePlatform("pc")).toBe("pc");
    expect(parsePlatform("xyz")).toBeNull();
    expect(parsePlatform(undefined)).toBeNull();
    expect(parsePlatform(["pc", "xbox"])).toBe("pc");
  });

  it("slug na URL", () => {
    expect(platformSlug("mobile")).toBe("celular");
    expect(platformSlug("nintendo")).toBe("nintendo");
  });

  it("condição para o IGDB", () => {
    expect(platformWhere("pc")).toBe("platforms = (6,14,3)");
    expect(platformWhere("mobile")).toBe("platforms = (34,39)");
    expect(platformWhere("playstation")).toBe("platforms.platform_family = 1");
    expect(platformWhere("xbox")).toBe("platforms.platform_family = 2");
    expect(platformWhere("nintendo")).toBe("platforms.platform_family = 5");
  });
});
