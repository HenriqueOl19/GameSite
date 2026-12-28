import { describe, expect, it } from "vitest";
import type { ReleaseInfo } from "../types";
import {
  formatCount,
  releasePhrase,
  mapDeveloperId,
  mapEngines,
  mapExtras,
  mapOfficialLinks,
  mapPerspectives,
  mapRatings,
  mapRelease,
  mapSeries,
  mapSeriesPage,
  mapStores,
  mapVideos,
} from "../detalhes";

const ts = (iso: string) => Date.parse(iso) / 1000;

describe("mapRelease", () => {
  it("usa first_release_date com o formato da release_dates dessa data", () => {
    expect(
      mapRelease({ first_release_date: 1645747200, release_dates: [{ date: 1645747200, date_format: 0, y: 2022, m: 2 }] }),
    ).toEqual({ timestamp: 1645747200, year: 2022, month: 2, quarter: null, precision: "day" });
  });

  it("jogo antigo só com first_release_date é data exata, nunca 'a definir'", () => {
    expect(mapRelease({ first_release_date: 1645747200 })).toMatchObject({ precision: "day", year: 2022 });
  });

  it("sem first_release_date: mês, ano, trimestre e a definir", () => {
    expect(mapRelease({ release_dates: [{ y: 2027, m: 11, date_format: 1, date: ts("2027-11-30T00:00:00Z") }] })).toMatchObject({
      precision: "month",
      year: 2027,
      month: 11,
    });
    expect(mapRelease({ release_dates: [{ y: 2027, date_format: 2 }] })).toMatchObject({ precision: "year", year: 2027 });
    expect(mapRelease({ release_dates: [{ y: 2027, date_format: 3 }] })).toMatchObject({ precision: "quarter", quarter: 1 });
    expect(mapRelease({ release_dates: [{ y: 2027, date_format: 6 }] })).toMatchObject({ precision: "quarter", quarter: 4 });
    expect(mapRelease({ release_dates: [{ date_format: 7 }] })).toMatchObject({ precision: "tbd" });
    expect(mapRelease({})).toEqual({ timestamp: null, year: null, month: null, quarter: null, precision: "tbd" });
  });

  it("sem first_release_date, vale a menor date", () => {
    const r = mapRelease({
      release_dates: [
        { date: ts("2027-05-01T00:00:00Z"), date_format: 0, y: 2027, m: 5 },
        { date: ts("2027-03-10T00:00:00Z"), date_format: 0, y: 2027, m: 3 },
      ],
    });
    expect(r).toMatchObject({ precision: "day", timestamp: ts("2027-03-10T00:00:00Z"), month: 3 });
  });
});

describe("mapRatings", () => {
  it("separa crítica e jogadores, arredondando", () => {
    expect(mapRatings({ aggregated_rating: 96.9, aggregated_rating_count: 10, rating: 93.43, rating_count: 2388 })).toEqual({
      critics: { score: 97, count: 10 },
      players: { score: 93, count: 2388 },
    });
  });

  it("sem avaliações, aquele lado é null", () => {
    expect(mapRatings({ aggregated_rating: 80, aggregated_rating_count: 0, rating_count: 5 })).toEqual({
      critics: null,
      players: null,
    });
  });
});

describe("mapStores", () => {
  const site = (type: number, url: string) => ({ type, url });

  it("ordena as lojas e usa os rótulos", () => {
    const stores = mapStores({
      websites: [
        site(23, "https://store.playstation.com/en-us/concept/1"),
        site(13, "https://store.steampowered.com/app/1"),
        site(22, "https://www.xbox.com/en-US/games/x"),
      ],
    });
    expect(stores).toEqual([
      { store: "steam", label: "Steam", url: "https://store.steampowered.com/app/1" },
      { store: "playstation", label: "PlayStation Store", url: "https://store.playstation.com/pt-br/concept/1" },
      { store: "xbox", label: "Xbox", url: "https://www.xbox.com/pt-BR/games/x" },
    ]);
  });

  it("versão brasileira respeita a caixa do idioma", () => {
    expect(mapStores({ websites: [site(22, "https://www.xbox.com/en-us/games/x")] })[0].url).toBe(
      "https://www.xbox.com/pt-br/games/x",
    );
  });

  it("ignora links inseguros, lojas repetidas e junta as App Stores", () => {
    const stores = mapStores({
      websites: [
        site(13, "http://store.steampowered.com/app/1"),
        site(13, "javascript:alert(1)"),
        site(13, "https://store.steampowered.com/app/2"),
        site(13, "https://store.steampowered.com/app/3"),
        site(10, "https://apps.apple.com/app/1"),
        site(11, "https://apps.apple.com/app/2"),
      ],
    });
    expect(stores.map((s) => s.url)).toEqual(["https://store.steampowered.com/app/2", "https://apps.apple.com/app/1"]);
    expect(stores[1]).toMatchObject({ store: "app-store", label: "App Store" });
  });

  it("rótulos de Epic, Nintendo e itch", () => {
    const stores = mapStores({
      websites: [site(16, "https://e.com"), site(24, "https://n.com"), site(15, "https://i.com")],
    });
    expect(stores.map((s) => s.label)).toEqual(["Epic Games Store", "Nintendo eShop", "itch.io"]);
  });
});

describe("mapOfficialLinks", () => {
  it("site oficial e Discord, e mais nada", () => {
    expect(
      mapOfficialLinks({
        websites: [
          { type: 3, url: "https://en.wikipedia.org/x" },
          { type: 18, url: "https://discord.gg/x" },
          { type: 1, url: "https://site.com" },
          { type: 5, url: "https://twitter.com/x" },
        ],
      }),
    ).toEqual([
      { kind: "site", label: "Site oficial", url: "https://site.com" },
      { kind: "discord", label: "Discord", url: "https://discord.gg/x" },
    ]);
  });
});

describe("perspectiva e motor", () => {
  it("traduz as perspectivas conhecidas", () => {
    expect(mapPerspectives({ player_perspectives: [{ id: 2 }, { id: 1 }, { id: 99 }] })).toEqual([
      "Terceira pessoa",
      "Primeira pessoa",
    ]);
    expect(mapPerspectives({ player_perspectives: [{ id: 3 }, { id: 7 }] })).toEqual([
      "Visão de cima / isométrica",
      "Realidade virtual",
    ]);
  });

  it("motores pelo nome", () => {
    expect(mapEngines({ game_engines: [{ name: "RAGE" }, { name: "" }] })).toEqual(["RAGE"]);
  });
});

describe("mapVideos", () => {
  const v = (name: string | undefined, video_id: string) => ({ name, video_id });

  it("traduz, ordena e numera os trailers do Elden Ring", () => {
    const videos = mapVideos({
      videos: [
        v("Trailer", "a"),
        v("Gameplay Trailer", "b"),
        v("Launch Trailer", "c"),
        v("Trailer", "d"),
        v("Trailer", "e"),
        v("Gameplay Trailer", "f"),
        v("Announcement Trailer", "g"),
        v("Accolades Trailer", "h"),
      ],
    });
    expect(videos.map((x) => x.label)).toEqual([
      "Anúncio",
      "Trailer",
      "Trailer 2",
      "Trailer 3",
      "Gameplay",
      "Gameplay 2",
      "Lançamento",
      "Elogios da crítica",
    ]);
    expect(videos[0].videoId).toBe("g");
  });

  it("nomes desconhecidos viram Vídeo, ids repetidos somem e o máximo é 8", () => {
    const videos = mapVideos({
      videos: [
        v("undefined", "a"),
        v("", "b"),
        v("Gameplay Video", "c"),
        v("Release Date Trailer", "d"),
        v("Dev Diary", "e"),
        v("Trailer", "a"),
        ...Array.from({ length: 4 }, (_, i) => v("Teaser", `t${i}`)),
      ],
    });
    expect(videos).toHaveLength(8);
    expect(videos.filter((x) => x.videoId === "a")).toHaveLength(1);
    expect(videos.map((x) => x.label)).toContain("Vídeo");
    expect(videos.map((x) => x.label)).toContain("Gameplay");
    expect(videos.map((x) => x.label)).toContain("Data de lançamento");
  });

  it("Diário de desenvolvimento", () => {
    expect(mapVideos({ videos: [v("Dev Diary", "x")] })[0].label).toBe("Diário de desenvolvimento");
  });
});

describe("mapExtras", () => {
  const g = (id: number, year: number, extra: object = {}) => ({
    id,
    slug: `g${id}`,
    name: `G${id}`,
    first_release_date: ts(`${year}-01-01T00:00:00Z`),
    ...extra,
  });

  it("agrupa, ordena do mais recente e filtra adultos e itens sem slug", () => {
    const extras = mapExtras({
      expansions: [g(1, 2020), g(2, 2024)],
      standalone_expansions: [g(3, 2022)],
      dlcs: [g(4, 2021), g(5, 2023, { themes: [42] }), { id: 6, name: "Sem slug" }],
      remakes: [g(7, 2019)],
      remasters: [g(8, 2025)],
    });
    expect(extras.expansions.map((x) => x.id)).toEqual([2, 3, 1]);
    expect(extras.dlcs.map((x) => x.id)).toEqual([4]);
    expect(extras.remakes.map((x) => x.id)).toEqual([8, 7]);
  });

  it("no máximo 12 por grupo", () => {
    const extras = mapExtras({ dlcs: Array.from({ length: 15 }, (_, i) => g(i + 1, 2000 + i)) });
    expect(extras.dlcs).toHaveLength(12);
  });
});

describe("série e estúdio", () => {
  it("página da série: coleção (série principal), senão franquia; precisa de slug e nome", () => {
    expect(mapSeriesPage({ franchises: [{ id: 1, slug: "zelda-f", name: "Zelda F" }], collections: [{ id: 2, slug: "the-legend-of-zelda", name: "The Legend of Zelda" }] })).toEqual({ slug: "the-legend-of-zelda", name: "The Legend of Zelda" });
    expect(mapSeriesPage({ franchises: [{ id: 1, slug: "call-of-duty", name: "Call of Duty" }], collections: [{ id: 2 }] })).toEqual({ slug: "call-of-duty", name: "Call of Duty" });
    expect(mapSeriesPage({ collections: [{ id: 2, slug: "Ruim!", name: "X" }] })).toBeNull();
    expect(mapSeriesPage({})).toBeNull();
  });

  it("franquia, senão coleção", () => {
    expect(mapSeries({ franchises: [{ id: 8190 }], collections: [{ id: 1 }] })).toEqual({ kind: "franchise", id: 8190 });
    expect(mapSeries({ collections: [{ id: 847 }] })).toEqual({ kind: "collection", id: 847 });
    expect(mapSeries({})).toBeNull();
  });

  it("primeiro desenvolvedor", () => {
    expect(
      mapDeveloperId({
        involved_companies: [
          { developer: false, company: { id: 139 } },
          { developer: true, company: { id: 29 } },
          { developer: true, company: { id: 365 } },
        ],
      }),
    ).toBe(29);
    expect(mapDeveloperId({ involved_companies: [{ developer: false, company: { id: 1 } }] })).toBeNull();
  });
});

describe("releasePhrase", () => {
  const NOW = new Date("2026-12-21T00:00:00Z");
  const day = (iso: string): ReleaseInfo => {
    const d = new Date(iso);
    return { timestamp: d.getTime() / 1000, year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, quarter: null, precision: "day" };
  };
  const vague = (precision: ReleaseInfo["precision"], year: number, extra: Partial<ReleaseInfo> = {}): ReleaseInfo => ({
    timestamp: null,
    year,
    month: null,
    quarter: null,
    precision,
    ...extra,
  });

  it("data exata no passado", () => {
    expect(releasePhrase(day("2022-02-25T00:00:00Z"), NOW)).toEqual({
      text: "Lançado em 25 de fevereiro de 2022",
      countdown: null,
    });
  });

  it("data exata no futuro, com contagem", () => {
    expect(releasePhrase(day("2027-11-19T00:00:00Z"), NOW)).toEqual({
      text: "Lança em 19 de novembro de 2027",
      countdown: "faltam 333 dias",
    });
    expect(releasePhrase(day("2026-12-22T00:00:00Z"), NOW).countdown).toBe("falta 1 dia");
  });

  it("hoje conta como lançado", () => {
    expect(releasePhrase(day("2026-12-21T00:00:00Z"), NOW)).toEqual({
      text: "Lançado em 21 de dezembro de 2026",
      countdown: null,
    });
  });

  it("datas imprecisas no futuro", () => {
    expect(releasePhrase(vague("month", 2027, { month: 11 }), NOW).text).toBe("Previsto para novembro de 2027");
    expect(releasePhrase(vague("year", 2027), NOW).text).toBe("Previsto para 2027");
    expect(releasePhrase(vague("quarter", 2027, { quarter: 1 }), NOW).text).toBe("Previsto para o 1º trimestre de 2027");
  });

  it("datas imprecisas no passado mostram só o ano", () => {
    expect(releasePhrase(vague("month", 2022, { month: 3 }), NOW).text).toBe("Lançado em 2022");
    expect(releasePhrase(vague("year", 2022), NOW).text).toBe("Lançado em 2022");
    expect(releasePhrase(vague("quarter", 2022, { quarter: 2 }), NOW).text).toBe("Lançado em 2022");
  });

  it("a definir", () => {
    expect(releasePhrase({ timestamp: null, year: null, month: null, quarter: null, precision: "tbd" }, NOW)).toEqual({
      text: "Data a definir",
      countdown: null,
    });
  });
});

describe("formatCount", () => {
  it("separador de milhar pt-BR", () => {
    expect(formatCount(2388)).toBe("2.388");
    expect(formatCount(1234567)).toBe("1.234.567");
    expect(formatCount(10)).toBe("10");
  });
});
