import { describe, expect, it } from "vitest";
import fixture from "./fixtures/game-detail.json";
import { GAME_DETAIL_FIELDS, GAME_SUMMARY_FIELDS, mapGameDetail, mapGameSummary } from "../mappers";
import type { Style, StyleSource } from "../types";

const STYLE_RPG: Style = { slug: "rpg", name: "RPG", source: "genre", igdbId: 12 };
const STYLE_MUNDO: Style = { slug: "mundo-aberto", name: "Mundo aberto", source: "theme", igdbId: 38 };
const findStyle = (source: StyleSource, id: number) =>
  [STYLE_RPG, STYLE_MUNDO].find((s) => s.source === source && s.igdbId === id);

describe("mapGameSummary", () => {
  it("converte ano e arredonda a nota", () => {
    const g = mapGameSummary({ id: 1, slug: "x", name: "X", first_release_date: 1645747200, total_rating: 93.7 });
    expect(g.year).toBe(2022);
    expect(g.rating).toBe(94);
    expect(g.releaseDate).toBe(1645747200 * 1000);
  });

  it("aguenta jogo sem nenhum campo opcional", () => {
    expect(mapGameSummary({ id: 1, slug: "x", name: "X" })).toEqual({
      id: 1,
      slug: "x",
      name: "X",
      coverUrl: null,
      year: null,
      rating: null,
      genres: [],
      platformFamilies: [],
      releaseDate: null,
    });
  });

  it("traduz o gênero pela tabela de estilos e mantém o nome do IGDB quando não conhece", () => {
    const g = mapGameSummary({
      id: 1,
      slug: "x",
      name: "X",
      genres: [
        { id: 12, name: "Role-playing (RPG)" },
        { id: 999, name: "Weird" },
      ],
    });
    expect(g.genres).toEqual(["RPG", "Weird"]);
  });

  it("monta a URL da capa e lista os gêneros", () => {
    const g = mapGameSummary(fixture);
    expect(g.coverUrl).toBe("https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg");
    expect(g.genres).toEqual(["RPG", "Aventura"]);
  });
});

describe("mapGameDetail", () => {
  it("usa o 1º artwork como destaque", () => {
    expect(mapGameDetail(fixture, findStyle).heroUrl).toBe(
      "https://images.igdb.com/igdb/image/upload/t_1080p/ar1.jpg",
    );
  });

  it("sem artworks usa o 1º screenshot; sem os dois, a capa", () => {
    const semArt = { ...fixture, artworks: undefined };
    expect(mapGameDetail(semArt, findStyle).heroUrl).toBe(
      "https://images.igdb.com/igdb/image/upload/t_1080p/sc1.jpg",
    );
    const soCapa = { ...fixture, artworks: undefined, screenshots: undefined };
    expect(mapGameDetail(soCapa, findStyle).heroUrl).toBe(
      "https://images.igdb.com/igdb/image/upload/t_1080p/co4jni.jpg",
    );
  });

  it("extrai desenvolvedor, vídeo, plataformas, resumo e screenshots", () => {
    const g = mapGameDetail(fixture, findStyle);
    expect(g.developer).toBe("FromSoftware");
    expect(g.platforms.filter((p) => p.available)).toEqual([
      { family: "pc", available: true, versions: ["Windows"] },
      { family: "playstation", available: true, versions: ["PS5"] },
    ]);
    expect(g.summary).toBe("Rise, Tarnished, and be guided by grace.");
    expect(g.screenshots).toEqual([
      "https://images.igdb.com/igdb/image/upload/t_1080p/sc1.jpg",
      "https://images.igdb.com/igdb/image/upload/t_1080p/sc2.jpg",
    ]);
  });

  it("tags usam o nome em pt-BR do estilo quando ele existe", () => {
    const g = mapGameDetail(fixture, findStyle);
    expect(g.tags).toEqual([
      { name: "RPG", styleSlug: "rpg" },
      { name: "Adventure", styleSlug: null },
      { name: "Action", styleSlug: null },
      { name: "Mundo aberto", styleSlug: "mundo-aberto" },
    ]);
  });

  it("remove dos parecidos jogos adultos, DLCs e versões", () => {
    const g = mapGameDetail(fixture, findStyle);
    expect(g.similar.map((s) => s.slug)).toEqual(["dark-souls-iii", "sekiro"]);
  });

  it("jogo mínimo não quebra", () => {
    const g = mapGameDetail({ id: 1, slug: "x", name: "X" }, findStyle);
    expect(g).toMatchObject({
      heroUrl: null,
      developer: null,
      summary: null,
      otherPlatforms: [],
      portuguese: { kind: "unknown" },
      classInd: null,
      gameModes: [],
      timeToBeat: null,
      tags: [],
      screenshots: [],
      similar: [],
    });
  });

  it("preenche a ficha: famílias, português, ClassInd e modos", () => {
    const g = mapGameDetail(fixture, findStyle);
    expect(g.platforms.map((p) => p.family)).toEqual(["pc", "playstation", "xbox", "nintendo", "mobile"]);
    expect(g.otherPlatforms).toEqual([]);
    expect(g.portuguese).toEqual({ kind: "pt-BR", interface: true, subtitles: true, audio: false });
    expect(g.classInd).toBe("16");
    expect(g.gameModes).toEqual([1, 2, 3]);
    expect(g.timeToBeat).toBeNull();
    expect(g.platformFamilies).toEqual(["pc", "playstation"]);
  });

  it("preenche lançamento, notas, lojas, vídeos, série e estúdio; fileiras vêm vazias", () => {
    const g = mapGameDetail(fixture, findStyle);
    expect(g.release).toMatchObject({ precision: "day", year: 2022 });
    expect(g.ratings).toEqual({ critics: { score: 97, count: 10 }, players: { score: 93, count: 2388 } });
    expect(g.stores.map((x) => x.store)).toEqual(["steam"]);
    expect(g.videos).toEqual([{ videoId: "E3Huy2cdih0", label: "Gameplay" }]);
    expect(g.series).toEqual({ kind: "franchise", id: 8190 });
    expect(g.seriesPage).toBeNull();
    const withSlug = mapGameDetail({ ...fixture, collections: [{ id: 10964, slug: "elden-ring", name: "Elden Ring" }] }, findStyle);
    expect(withSlug.seriesPage).toEqual({ slug: "elden-ring", name: "Elden Ring" });
    expect(g.developerId).toBe(1012);
    expect(g.extras.expansions.map((x) => x.slug)).toEqual(["shadow-of-the-erdtree"]);
    expect(g.perspectives).toEqual(["Terceira pessoa"]);
    expect(g.engines).toEqual(["Dantelion"]);
    expect(g.franchiseGames).toEqual([]);
    expect(g.studioGames).toEqual([]);
  });
});

describe("campos pedidos ao IGDB", () => {
  it("o resumo pede as plataformas com família", () => {
    expect(GAME_SUMMARY_FIELDS).toContain("platforms.id");
    expect(GAME_SUMMARY_FIELDS).toContain("platforms.platform_family");
  });

  it("o detalhe pede idiomas, classificação, modos, abreviações e plataformas dos parecidos", () => {
    for (const field of [
      "language_supports.language.locale",
      "language_supports.language_support_type",
      "age_ratings.organization",
      "age_ratings.rating_category.rating",
      "game_modes",
      "platforms.abbreviation",
      "similar_games.platforms.platform_family",
    ]) {
      expect(GAME_DETAIL_FIELDS).toContain(field);
    }
  });

  it("o detalhe pede lançamento, notas, sites, série, extras, perspectiva, motor e vídeos", () => {
    for (const field of [
      "release_dates.date_format",
      "aggregated_rating_count",
      "websites.type",
      "franchises.id",
      "collections.id",
      "dlcs.slug",
      "expansions.slug",
      "standalone_expansions.slug",
      "remakes.slug",
      "remasters.slug",
      "player_perspectives.id",
      "game_engines.name",
      "videos.name",
      "involved_companies.company.id",
    ]) {
      expect(GAME_DETAIL_FIELDS).toContain(field);
    }
  });
});
