import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ListItem } from "../lista";
import type { GameSummary } from "@/lib/catalog/types";
import { listToCsv, listToJson, parseImportText, pickMatch, IMPORT_MAX } from "../dadosLista";

const item = (over: Partial<ListItem>): ListItem => ({
  id: 1, slug: "hades", name: "Hades", coverUrl: null, year: 2020, rating: 90, genres: ["Roguelite"], platformFamilies: ["pc"], status: "zerei", addedAt: Date.UTC(2026, 0, 10, 12), ...over,
});
const game = (id: number, name: string, year: number | null): GameSummary => ({ id, slug: name.toLowerCase().replace(/\W+/g, "-"), name, coverUrl: null, year, rating: null, genres: [], platformFamilies: [] });

describe("baixar meus dados", () => {
  it("planilha com cabeçalho em português, ponto e vírgula (Excel do Brasil) e aspas quando precisa", () => {
    const csv = listToCsv(
      [
        item({ finishedAt: Date.UTC(2026, 2, 5, 12), steamMinutes: 1500 }),
        item({ id: 2, slug: "celeste", name: 'Celeste; "Farewell"', status: "desejo", target: 2990 }),
      ],
      "https://site.app",
    );
    const lines = csv.replace(/^\uFEFF/, "").trim().split("\r\n");
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(lines[0]).toBe("nome;situação;ano;adicionado em;zerado em;preço-alvo (R$);horas na Steam;link");
    expect(lines[1]).toBe("Hades;Zerei;2020;2026-01-10;2026-03-05;;25;https://site.app/jogo/hades");
    expect(lines[2]).toBe('"Celeste; ""Farewell""";Quero jogar (falta comprar);2020;2026-01-10;;29,90;;https://site.app/jogo/celeste');
  });

  it("JSON com tudo o que está salvo, para guardar ou levar para outro lugar", () => {
    const json = JSON.parse(listToJson([item({})], Date.UTC(2026, 11, 31)));
    expect(json).toMatchObject({ site: "SavePoint", exportadoEm: "2026-12-31T00:00:00.000Z", total: 1 });
    expect(json.jogos[0]).toMatchObject({ slug: "hades", name: "Hades", status: "zerei" });
  });
});

describe("importar lista", () => {
  it("um nome por linha: tira linhas vazias, repetidas, marcadores e o ano entre parênteses", () => {
    expect(parseImportText("Hades\n\n- Celeste (2018)\nhades\n• Hollow Knight\n1. Outer Wilds")).toEqual([
      { name: "Hades", year: null, status: null },
      { name: "Celeste", year: 2018, status: null },
      { name: "Hollow Knight", year: null, status: null },
      { name: "Outer Wilds", year: null, status: null },
    ]);
  });

  it("planilha com cabeçalho: acha a coluna do nome e a da situação, com vírgula, ponto e vírgula ou tab", () => {
    expect(parseImportText('Title,Status,Platform\n"Hades",Completed,PC\nCeleste,Playing,Switch\nSilksong,Wishlist,PC')).toEqual([
      { name: "Hades", year: null, status: "zerei" },
      { name: "Celeste", year: null, status: "jogando" },
      { name: "Silksong", year: null, status: "desejo" },
    ]);
    expect(parseImportText("nome;situação;ano\nHades;Zerei;2020\nCeleste;Quero jogar (falta comprar);2018")).toEqual([
      { name: "Hades", year: 2020, status: "zerei" },
      { name: "Celeste", year: 2018, status: "desejo" },
    ]);
    expect(parseImportText("Game\tStatus\nHades\tShelved")).toEqual([{ name: "Hades", year: null, status: "pausado" }]);
  });

  it(`no máximo ${IMPORT_MAX} jogos e nomes de tamanho razoável`, () => {
    const many = Array.from({ length: IMPORT_MAX + 50 }, (_, i) => `Jogo ${i}`).join("\n");
    expect(parseImportText(many)).toHaveLength(IMPORT_MAX);
    expect(parseImportText("x\n" + "a".repeat(300))).toEqual([]);
  });

  it("escolhe o resultado certo: nome igual primeiro, depois o mesmo ano, senão o primeiro", () => {
    const results = [game(1, "Hades II", 2025), game(2, "Hades", 2020), game(3, "Hades", 2018)];
    expect(pickMatch({ name: "hades", year: null, status: null }, results)?.id).toBe(2);
    expect(pickMatch({ name: "Hades", year: 2018, status: null }, results)?.id).toBe(3);
    expect(pickMatch({ name: "Hadez", year: null, status: null }, results)?.id).toBe(1);
    expect(pickMatch({ name: "Hades", year: null, status: null }, [])).toBeNull();
  });
});

describe("importar na lista", () => {
  type Lista = typeof import("../lista");
  let lista: Lista;
  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();
    lista = await import("../lista");
  });
  afterEach(() => vi.restoreAllMocks());

  it("sem horas, não grava horas da Steam; jogo não lançado só entra como Quero jogar", () => {
    vi.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 11, 31));
    lista.importToList([
      { game: game(1, "Hades", 2020), status: "zerei" },
      { game: { ...game(2, "Futuro", 2028), releaseDate: Date.UTC(2028, 0, 1) }, status: "zerei" },
    ]);
    const j = JSON.parse(localStorage.getItem("gamesite:lista") ?? "null").jogos;
    expect(j.hades).toMatchObject({ status: "zerei" });
    expect(j.hades.steamMinutes).toBeUndefined();
    expect(j.futuro.status).toBe("desejo");
  });
});
