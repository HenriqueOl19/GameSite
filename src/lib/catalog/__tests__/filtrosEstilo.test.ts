import { describe, expect, it } from "vitest";
import { parseFilters } from "../filtros";
import { activeChips, styleHref } from "../filtrosEstilo";

const NOW = new Date("2026-12-21T00:00:00Z");

describe("filtros da página do estilo", () => {
  it("monta o endereço com ordem, filtros e página, sem nome nem estilo", () => {
    const f = parseFilters({ q: "zelda", estilo: "luta", plataforma: "pc", nota: "80", pt: "1", ordem: "nota" }, NOW);
    expect(styleHref("/estilo/soulslike", "melhores", f)).toBe("/estilo/soulslike?ordem=melhores&plataforma=pc&nota=80&pt=1");
    expect(styleHref("/estilo/soulslike", "em-alta", f, 3)).toBe("/estilo/soulslike?ordem=em-alta&plataforma=pc&nota=80&pt=1&pagina=3");
    expect(styleHref("/estilo/soulslike", "em-alta", parseFilters({}, NOW))).toBe("/estilo/soulslike?ordem=em-alta");
  });

  it("uma etiqueta por filtro ativo, cada uma levando à página sem ele", () => {
    const f = parseFilters({ plataforma: "playstation", de: "2015", ate: "2020", nota: "70", classificacao: "14", amigos: "coop", pt: "1", gp: "1" }, NOW);
    const chips = activeChips("/estilo/rpg", "melhores", f);
    expect(chips.map((c) => c.label)).toEqual([
      "PlayStation",
      "De 2015 a 2020",
      "Nota 70+",
      "Até 14 anos",
      "Cooperativo",
      "Com português",
      "Game Pass",
    ]);
    expect(chips[0].href).toBe("/estilo/rpg?ordem=melhores&de=2015&ate=2020&nota=70&pt=1&amigos=coop&gp=1&classificacao=14");
    expect(chips[1].href).not.toContain("de=");
    expect(chips[1].href).not.toContain("ate=");
  });

  it("ano de um lado só e classificação livre", () => {
    expect(activeChips("/e", "em-alta", parseFilters({ de: "2020" }, NOW)).map((c) => c.label)).toEqual(["A partir de 2020"]);
    expect(activeChips("/e", "em-alta", parseFilters({ ate: "2010" }, NOW)).map((c) => c.label)).toEqual(["Até 2010"]);
    expect(activeChips("/e", "em-alta", parseFilters({ classificacao: "L" }, NOW)).map((c) => c.label)).toEqual(["Livre"]);
    expect(activeChips("/e", "em-alta", parseFilters({}, NOW))).toEqual([]);
    expect(activeChips("/e", "em-alta", parseFilters({ duracao: "20" }, NOW))).toEqual([{ label: "Até 20 h", href: "/e?ordem=em-alta" }]);
  });

  it("com os consoles da pessoa, a etiqueta 'Seus consoles' leva a todas as plataformas", () => {
    const f = { ...parseFilters({ nota: "80" }, NOW), mine: ["playstation" as const, "nintendo" as const] };
    const chips = activeChips("/estilo/rpg", "melhores", f);
    expect(chips.map((c) => c.label)).toEqual(["Seus consoles", "Nota 80+"]);
    expect(chips[0].href).toBe("/estilo/rpg?ordem=melhores&plataforma=todas&nota=80");
    const todas = { ...parseFilters({ plataforma: "todas" }, NOW), mine: ["playstation" as const] };
    expect(activeChips("/estilo/rpg", "melhores", todas)).toEqual([]);
    expect(styleHref("/estilo/rpg", "melhores", todas)).toBe("/estilo/rpg?ordem=melhores&plataforma=todas");
  });
});
