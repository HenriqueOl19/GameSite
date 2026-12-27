import { describe, expect, it } from "vitest";
import { filtersToParams, filtersWhere, parseFilters } from "../filtros";
import { getStyle, styleWhereClause } from "../styles";

const NOW = new Date("2026-12-22T12:00:00Z");

describe("parseFilters", () => {
  it("sem parâmetros, tudo no padrão", () => {
    expect(parseFilters({}, NOW)).toEqual({
      q: "",
      platform: null,
      allPlatforms: false,
      mine: [],
      style: null,
      from: null,
      to: null,
      minRating: null,
      portuguese: false,
      friends: null,
      gamePass: false,
      maxAge: null,
      maxHours: null,
      sort: "populares",
      page: 1,
    });
  });

  it("lê todos os filtros", () => {
    const f = parseFilters(
      { q: " zelda ", plataforma: "celular", estilo: "rpg", de: "2020", ate: "2024", nota: "80", pt: "1", classificacao: "12", ordem: "nota", pagina: "2" },
      NOW,
    );
    expect(f).toMatchObject({ q: "zelda", platform: "mobile", from: 2020, to: 2024, minRating: 80, portuguese: true, maxAge: "12", sort: "nota", page: 2 });
    expect(f.style?.slug).toBe("rpg");
  });

  it("valores inválidos viram o padrão", () => {
    const f = parseFilters(
      { plataforma: "atari", estilo: "nao-existe", nota: "75", classificacao: "13", de: "abc", ate: "3000", ordem: "x", pagina: "0" },
      NOW,
    );
    expect(f).toMatchObject({ platform: null, style: null, minRating: null, maxAge: null, from: null, to: null, sort: "populares", page: 1 });
    expect(parseFilters({ de: "1970" }, NOW).from).toBeNull();
    expect(parseFilters({ ate: "2028" }, NOW).to).toBe(2028);
    expect(parseFilters({ ate: "2029" }, NOW).to).toBeNull();
  });

  it("lê 'Com amigos' e 'Game Pass'", () => {
    expect(parseFilters({ amigos: "sofa", gp: "1" }, NOW)).toMatchObject({ friends: "sofa", gamePass: true });
    expect(parseFilters({ amigos: "x", gp: "sim" }, NOW)).toMatchObject({ friends: null, gamePass: false });
  });

  it("lê a duração (jogos curtos) e devolve no endereço", () => {
    expect(parseFilters({ duracao: "10" }, NOW).maxHours).toBe(10);
    expect(parseFilters({ duracao: "7" }, NOW).maxHours).toBeNull();
    expect(filtersToParams(parseFilters({ duracao: "5" }, NOW))).toBe("duracao=5");
  });

  it("ano 'de' maior que 'até' troca os dois", () => {
    expect(parseFilters({ de: "2024", ate: "2020" }, NOW)).toMatchObject({ from: 2020, to: 2024 });
  });
});

describe("filtersWhere", () => {
  it("monta as condições do IGDB", () => {
    const f = parseFilters({ plataforma: "nintendo", estilo: "rpg", de: "2020", ate: "2024", nota: "80", pt: "1", classificacao: "12" }, NOW);
    const w = filtersWhere(f, NOW);
    expect(w).toContain("platforms.platform_family = 5");
    expect(w).toContain(styleWhereClause(getStyle("rpg")!));
    expect(w).toContain("first_release_date >= 1577836800");
    expect(w).toContain("first_release_date < 1735689600");
    expect(w).toContain("total_rating >= 80");
    expect(w).toContain("language_supports.language = 21");
    expect(w).toContain("age_ratings.rating_category = (28,29,30)");
  });

  it("com amigos: cooperativo, mesmo sofá, online", () => {
    const w = (amigos: string) => filtersWhere(parseFilters({ amigos }, NOW), NOW);
    expect(w("coop")).toBe("game_modes = (3)");
    expect(w("sofa")).toBe("(multiplayer_modes.offlinecoop = true | multiplayer_modes.splitscreen = true)");
    expect(w("online")).toBe("(multiplayer_modes.onlinecoop = true | multiplayer_modes.onlinemax > 1)");
  });

  it("sem filtros, vazio", () => {
    expect(filtersWhere(parseFilters({}, NOW), NOW)).toBe("");
  });
});

describe("filtersToParams", () => {
  const f = parseFilters({ q: "zelda", plataforma: "nintendo", nota: "80", pagina: "3" }, NOW);
  it("omite os padrões e zera a página", () => {
    expect(filtersToParams(f)).toBe("q=zelda&plataforma=nintendo&nota=80");
    expect(filtersToParams(parseFilters({}, NOW))).toBe("");
  });
  it("tira um filtro e escolhe a página", () => {
    expect(filtersToParams(f, { platform: null })).toBe("q=zelda&nota=80");
    expect(filtersToParams(f, { page: 2 })).toBe("q=zelda&plataforma=nintendo&nota=80&pagina=2");
  });
  it("amigos e Game Pass na URL", () => {
    expect(filtersToParams(parseFilters({ pt: "1", amigos: "online", gp: "1", classificacao: "L" }, NOW))).toBe("pt=1&amigos=online&gp=1&classificacao=L");
  });
  it("todos os campos", () => {
    const all = parseFilters({ estilo: "rpg", de: "2020", ate: "2024", pt: "1", classificacao: "L", ordem: "recentes" }, NOW);
    expect(filtersToParams(all)).toBe("estilo=rpg&de=2020&ate=2024&pt=1&classificacao=L&ordem=recentes");
  });

  it("texto só com aspas ou barras conta como vazio", () => {
    expect(parseFilters({ q: ' "\\" ' }, NOW).q).toBe("");
    expect(parseFilters({ q: 'ze"lda' }, NOW).q).toBe("zelda");
  });

  it("página tem limite de 100", () => {
    expect(parseFilters({ pagina: "999999" }, NOW).page).toBe(100);
  });
});

describe("consoles da pessoa na busca e nos estilos", () => {
  it("sem plataforma no endereço, valem os consoles da pessoa", () => {
    const f = { ...parseFilters({}), mine: ["pc", "nintendo"] as const };
    expect(filtersWhere({ ...f, mine: [...f.mine] })).toContain("(platforms = (6,14,3) | platforms.platform_family = 5)");
  });

  it("?plataforma=todas ignora os consoles e continua nos links", () => {
    const f = parseFilters({ plataforma: "todas", q: "zelda" });
    expect(f.allPlatforms).toBe(true);
    expect(filtersWhere({ ...f, mine: ["pc"] })).not.toContain("platforms");
    expect(filtersToParams(f)).toBe("q=zelda&plataforma=todas");
  });

  it("uma plataforma no endereço vale sozinha", () => {
    const f = parseFilters({ plataforma: "xbox" });
    expect(filtersWhere({ ...f, mine: ["pc"] })).toBe("platforms.platform_family = 2");
  });
});
