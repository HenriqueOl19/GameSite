const getGamePassIds = vi.fn();
vi.mock("@/lib/precos/assinaturas", () => ({ getGamePassIds: () => getGamePassIds() }));

import { beforeEach, describe, expect, it, vi } from "vitest";
import fixture from "./fixtures/game-detail.json";

const igdbQuery = vi.fn();
vi.mock("@/lib/igdb/client", () => ({
  igdbQuery: (endpoint: string, body: string, opts: unknown) => igdbQuery(endpoint, body, opts),
}));

import {
  buscarJogos,
  explorarJogos,
  getJogosPorSlugs,
  sortearJogo,
  gostoDosJogos,
  getJogosComLojas,
  getCooperativos,
  getAcabaramDeSair,
  getEmAlta,
  getEmBreve,
  getEmAltaDoEstilo,
  getJogo,
  getJogoBase,
  getJogosDoEstilo,
  getSemprePopulares,
  getTemposParaZerar,
  getCurtosBemAvaliados,
  getCandidatosClube,
  getBaralhoMatch,
  getParecidos,
  getMelhoresDaPlataforma,
  getFranquia,
  getMelhoresDoAno,
} from "../catalog";
import type { Style } from "../types";
import { parseFilters } from "../filtros";

const NOW = new Date("2026-12-21T00:00:00Z");
const CUTOFF = 1766275200;
const SOULSLIKE: Style = { slug: "soulslike", name: "Soulslike", source: "keyword", igdbId: 17326 };

/**
 * popularity_primitives devolve {2:9, 3:7, 1:5} na 1ª página (ou quando filtrado por game_id)
 * e nada nas páginas seguintes; games devolve os ids dados.
 */
function mockRanking(gameIds: number[]) {
  igdbQuery.mockImplementation(async (endpoint: string, body: string) => {
    if (endpoint === "popularity_primitives") {
      if (body.includes("offset") && !body.includes("offset 0")) return [];
      return [
        { game_id: 2, value: 9 },
        { game_id: 3, value: 7 },
        { game_id: 1, value: 5 },
      ];
    }
    if (body.includes("offset 500")) return [];
    return gameIds.map((id) => ({ id, slug: `jogo-${id}`, name: `Jogo ${id}` }));
  });
}

const bodiesFor = (endpoint: string) => igdbQuery.mock.calls.filter((c) => c[0] === endpoint).map((c) => c[1] as string);

const bodyFor = (endpoint: string) => igdbQuery.mock.calls.find((c) => c[0] === endpoint)?.[1] as string;

beforeEach(() => {
  igdbQuery.mockReset();
});

describe("getEmAlta", () => {
  it("a consulta é a mesma em horários diferentes do mesmo dia", async () => {
    mockRanking([1, 2, 3]);
    await getEmAlta(21, new Date("2026-12-21T08:00:00Z"));
    await getEmAlta(21, new Date("2026-12-21T20:00:00Z"));
    const games = bodiesFor("games");
    expect(games[0]).toBe(games[games.length - 1]);
  });

  it("com vários consoles, o jogo precisa estar em pelo menos um deles", async () => {
    mockRanking([1, 2, 3]);
    await getEmAlta(21, NOW, ["pc", "nintendo"]);
    expect(bodyFor("games")).toContain("(platforms = (6,14,3) | platforms.platform_family = 5)");
  });

  it("pede a popularidade do tipo 3 em ordem decrescente", async () => {
    mockRanking([1, 2, 3]);
    await getEmAlta(21, NOW);
    const body = bodyFor("popularity_primitives");
    expect(body).toContain("where popularity_type = 3");
    expect(body).toContain("sort value desc");
    expect(igdbQuery.mock.calls[0][2]).toEqual({ revalidate: 21600 });
  });

  it("busca só os ids populares, lançados nos últimos 12 meses, com os filtros comuns", async () => {
    mockRanking([1, 2, 3]);
    await getEmAlta(21, NOW);
    const body = bodyFor("games");
    expect(body).toContain("where id = (2,3,1)");
    expect(body).toContain(`first_release_date >= ${CUTOFF}`);
    expect(body).toContain("themes != (42)");
    expect(body).toContain("version_parent = null");
    expect(body).toContain("artworks.image_id");
  });

  it("olha as 1500 primeiras posições do ranking (3 páginas)", async () => {
    mockRanking([1, 2, 3]);
    await getEmAlta(21, NOW);
    const bodies = bodiesFor("popularity_primitives");
    expect(bodies).toHaveLength(3);
    expect(bodies[0]).toContain("offset 0");
    expect(bodies[1]).toContain("offset 500");
    expect(bodies[2]).toContain("offset 1000");
  });

  it("devolve na ordem da popularidade, com heroUrl", async () => {
    mockRanking([1, 2, 3]);
    const games = await getEmAlta(21, NOW);
    expect(games.map((g) => g.id)).toEqual([2, 3, 1]);
    expect(games[0]).toHaveProperty("heroUrl", null);
  });
});

describe("getSemprePopulares", () => {
  it("pega os populares lançados há mais de 12 meses", async () => {
    mockRanking([1]);
    await getSemprePopulares(20, NOW);
    expect(bodyFor("games")).toContain(`first_release_date < ${CUTOFF}`);
  });
});

describe("getEmAltaDoEstilo", () => {
  it("pega os lançamentos recentes do estilo e ordena pela popularidade deles", async () => {
    mockRanking([1, 3, 4]);
    const games = await getEmAltaDoEstilo(SOULSLIKE, 20, NOW);
    const gamesBody = bodiesFor("games")[0];
    expect(gamesBody).toContain("keywords = (17326)");
    expect(gamesBody).toContain(`first_release_date >= ${CUTOFF}`);
    expect(gamesBody).toContain(`first_release_date <= ${NOW.getTime() / 1000 + 86400}`);
    expect(gamesBody).toContain("themes != (42)");
    const popBody = bodyFor("popularity_primitives");
    expect(popBody).toContain("popularity_type = 3");
    expect(popBody).toContain("game_id = (1,3,4)");
    expect(games.map((g) => g.id)).toEqual([3, 1]);
  });

  it("estilo sem lançamentos recentes devolve vazio sem consultar a popularidade", async () => {
    mockRanking([]);
    await expect(getEmAltaDoEstilo(SOULSLIKE, 20, NOW)).resolves.toEqual([]);
    expect(bodiesFor("popularity_primitives")).toHaveLength(0);
  });
});

describe("jogos curtos e tempo para zerar", () => {
  it("filtro de duração pega antes os jogos curtos e junta como lista de ids", async () => {
    igdbQuery.mockImplementation(async (endpoint: string, body: string) => {
      if (endpoint === "game_time_to_beats") return body.includes("offset 0") ? [{ game_id: 7 }, { game_id: 9 }] : [];
      return [{ id: 7, slug: "curto", name: "Curto" }];
    });
    const res = await explorarJogos(parseFilters({ duracao: "5" }, NOW), NOW);
    const ttb = bodyFor("game_time_to_beats");
    expect(ttb).toContain("hastily <= 18000");
    expect(ttb).toContain("count >= 2");
    expect(bodyFor("games")).toContain("id = (7,9)");
    expect(res.games.map((g) => g.slug)).toEqual(["curto"]);
  });

  it("duração sem nenhum jogo: vazio sem consultar jogos", async () => {
    igdbQuery.mockResolvedValue([]);
    expect(await explorarJogos(parseFilters({ duracao: "5" }, NOW), NOW)).toEqual({ games: [], hasMore: false });
    expect(bodiesFor("games")).toEqual([]);
  });

  it("tempos de vários jogos: história principal, ou o normal quando falta", async () => {
    igdbQuery.mockResolvedValue([
      { game_id: 1, hastily: 36000, normally: 50000 },
      { game_id: 2, normally: 7200 },
      { game_id: 3 },
      // Principal (837 h) muito acima do 100% (180 h): dado errado, vale o 100%.
      { game_id: 4, hastily: 837 * 3600, normally: 3678 * 3600, completely: 180 * 3600 },
      // Principal um pouco acima dos extras: desce para os extras.
      { game_id: 5, hastily: 13 * 3600, normally: 12 * 3600, completely: 25 * 3600 },
    ]);
    expect(await getTemposParaZerar([1, 2, 3, 4, 5])).toEqual({ 1: 36000, 2: 7200, 4: 180 * 3600, 5: 12 * 3600 });
    expect(bodyFor("game_time_to_beats")).toContain("completely");
    expect(bodyFor("game_time_to_beats")).toContain("game_id = (1,2,3,4,5)");
    igdbQuery.mockClear();
    expect(await getTemposParaZerar([])).toEqual({});
    expect(igdbQuery).not.toHaveBeenCalled();
  });

  it("candidatos do clube: até 15 h, nota 80+, 50+ avaliações", async () => {
    igdbQuery.mockImplementation(async (endpoint: string, body: string) =>
      endpoint === "game_time_to_beats" ? (body.includes("offset 0") ? [{ game_id: 4 }] : []) : [{ id: 4, slug: "c", name: "C" }],
    );
    const games = await getCandidatosClube();
    expect(bodyFor("game_time_to_beats")).toContain("hastily <= 54000");
    expect(bodyFor("games")).toContain("total_rating >= 80 & total_rating_count >= 50");
    expect(games.map((g) => g.slug)).toEqual(["c"]);
  });

  it("parecidos: os similar_games de cada jogo, sem versões nem adultos", async () => {
    igdbQuery.mockResolvedValue([
      { name: "Hades", similar_games: [{ id: 2, slug: "bastion", name: "Bastion" }, { id: 3, slug: "edicao", name: "Edição", version_parent: 9 }] },
    ]);
    const out = await getParecidos(["hades", "celeste"]);
    expect(bodyFor("games")).toContain('where slug = ("hades","celeste")');
    expect(out).toHaveLength(1);
    expect(out[0].source).toBe("Hades");
    expect(out[0].similar.map((g) => g.slug)).toEqual(["bastion"]);
  });

  it("baralho do match: populares e bem avaliados, só com capa", async () => {
    igdbQuery.mockResolvedValue([
      { id: 4, slug: "c", name: "C", cover: { image_id: "x" } },
      { id: 5, slug: "sem-capa", name: "Sem capa" },
    ]);
    const games = await getBaralhoMatch();
    expect(bodyFor("games")).toContain("total_rating >= 75 & total_rating_count >= 150 & cover != null");
    expect(bodyFor("games")).toContain("limit 500");
    expect(games.map((g) => g.slug)).toEqual(["c"]);
  });

  it("curtinhos bem avaliados: até 10 h, nota alta", async () => {
    igdbQuery.mockImplementation(async (endpoint: string, body: string) =>
      endpoint === "game_time_to_beats" ? (body.includes("offset 0") ? [{ game_id: 4 }] : []) : [{ id: 4, slug: "c", name: "C" }],
    );
    const games = await getCurtosBemAvaliados(12);
    expect(bodyFor("game_time_to_beats")).toContain("hastily <= 36000");
    const g = bodyFor("games");
    expect(g).toContain("id = (4)");
    expect(g).toContain("total_rating >= 80");
    expect(games.map((x) => x.slug)).toEqual(["c"]);
  });
});

describe("getJogosDoEstilo com filtros", () => {
  it("junta os filtros à consulta, sem repetir o estilo", async () => {
    igdbQuery.mockResolvedValue([{ id: 1, slug: "a", name: "A" }]);
    const filters = parseFilters({ plataforma: "pc", nota: "80", de: "2015", estilo: "luta" }, NOW);
    await getJogosDoEstilo(SOULSLIKE, "melhores", 1, NOW, filters);
    const body = bodyFor("games");
    expect(body).toContain("keywords = (17326)");
    expect(body).toContain("total_rating >= 80");
    expect(body).toContain(`first_release_date >= ${Date.UTC(2015, 0, 1) / 1000}`);
    expect(body).toContain("platforms = (");
    expect(body).not.toContain("genres = (4)");
  });

  it("'em alta' também filtra os candidatos", async () => {
    mockRanking([1, 2, 3]);
    await getJogosDoEstilo(SOULSLIKE, "em-alta", 1, NOW, parseFilters({ pt: "1" }, NOW));
    for (const body of bodiesFor("games")) expect(body).toContain("language_supports.language = 21");
  });

  it("Game Pass fora do ar: nenhum jogo, sem consultar", async () => {
    getGamePassIds.mockResolvedValue([]);
    const res = await getJogosDoEstilo(SOULSLIKE, "lancamentos", 1, NOW, parseFilters({ gp: "1" }, NOW));
    expect(res).toEqual({ games: [], hasMore: false });
    expect(bodiesFor("games")).toEqual([]);
  });
});

describe("getJogosDoEstilo", () => {
  it("'melhores' ordena pela nota com mínimo de avaliações e pagina", async () => {
    igdbQuery.mockResolvedValue(Array.from({ length: 31 }, (_, i) => ({ id: i + 1, slug: `j${i}`, name: "J" })));
    const res = await getJogosDoEstilo(SOULSLIKE, "melhores", 2, NOW);
    const body = bodyFor("games");
    expect(body).toContain("sort total_rating desc");
    expect(body).toContain("total_rating_count >= 20");
    expect(body).toContain("keywords = (17326)");
    expect(body).toContain("limit 31");
    expect(body).toContain("offset 30");
    expect(res.games).toHaveLength(30);
    expect(res.hasMore).toBe(true);
  });

  it("'lancamentos' ordena pela data, sem jogos futuros", async () => {
    igdbQuery.mockResolvedValue([{ id: 1, slug: "a", name: "A" }]);
    const res = await getJogosDoEstilo(SOULSLIKE, "lancamentos", 1, NOW);
    const body = bodyFor("games");
    expect(body).toContain("sort first_release_date desc");
    expect(body).toContain(`first_release_date <= ${NOW.getTime() / 1000 + 86400}`);
    expect(body).toContain("offset 0");
    expect(res.hasMore).toBe(false);
  });

  it("'em-alta' usa o ranking de popularidade com o filtro do estilo", async () => {
    mockRanking([1, 2, 3]);
    const res = await getJogosDoEstilo(SOULSLIKE, "em-alta", 1, NOW);
    expect(bodyFor("games")).toContain("keywords = (17326)");
    expect(res.games.map((g) => g.id)).toEqual([2, 3, 1]);
    expect(bodyFor("popularity_primitives")).toContain("game_id = (1,2,3)");
    expect(res.hasMore).toBe(false);
  });
});

describe("getJogo", () => {
  it("busca pelo slug e devolve o detalhe com tags em pt-BR", async () => {
    igdbQuery.mockResolvedValue([fixture]);
    const g = await getJogo("elden-ring");
    expect(bodyFor("games")).toContain('where slug = "elden-ring"');
    expect(igdbQuery.mock.calls[0][2]).toEqual({ revalidate: 86400 });
    expect(g?.name).toBe("Elden Ring");
    expect(g?.tags[0]).toEqual({ name: "RPG", styleSlug: "rpg" });
  });

  it("dois pedidos do mesmo jogo ao mesmo tempo (título e corpo da página) consultam o IGDB uma vez só", async () => {
    igdbQuery.mockResolvedValue([fixture]);
    const [a, b] = await Promise.all([getJogo("elden-ring"), getJogo("elden-ring")]);
    expect(a?.name).toBe("Elden Ring");
    expect(b?.name).toBe("Elden Ring");
    expect(igdbQuery.mock.calls.filter((c) => String(c[1]).includes('where slug = "elden-ring"'))).toHaveLength(1);
  });

  it("depois de pronto, um pedido novo consulta de novo (o cache de dados do Next é que guarda)", async () => {
    igdbQuery.mockResolvedValue([fixture]);
    await getJogo("elden-ring");
    await getJogo("elden-ring");
    expect(igdbQuery.mock.calls.filter((c) => String(c[1]).includes('where slug = "elden-ring"'))).toHaveLength(2);
  });

  it("getJogoBase traz o básico numa consulta só, sem franquia, estúdio e tempo para zerar", async () => {
    igdbQuery.mockResolvedValue([fixture]);
    const g = await getJogoBase("elden-ring");
    expect(g?.name).toBe("Elden Ring");
    expect(igdbQuery).toHaveBeenCalledTimes(1);
  });

  it("slug inexistente devolve null", async () => {
    igdbQuery.mockResolvedValue([]);
    await expect(getJogo("nao-existe")).resolves.toBeNull();
  });

  it("escapa o slug", async () => {
    igdbQuery.mockResolvedValue([]);
    await getJogo('x"; fields *');
    expect(bodyFor("games")).toContain('where slug = "x; fields *"');
  });

  const TTB = { hastily: 156960, normally: 414000, completely: 623880, count: 29 };

  it("busca o tempo para zerar pelo id do jogo e preenche a ficha", async () => {
    igdbQuery.mockImplementation(async (endpoint: string) => (endpoint === "games" ? [fixture] : [TTB]));
    const g = await getJogo("elden-ring");
    const body = bodyFor("game_time_to_beats");
    expect(body).toContain("where game_id = 119133");
    expect(body).toContain("limit 1");
    expect(g?.timeToBeat).toEqual(TTB);
  });

  it("se o tempo para zerar falhar, o jogo continua vindo, sem essa parte", async () => {
    igdbQuery.mockImplementation(async (endpoint: string) => {
      if (endpoint === "games") return [fixture];
      throw new Error("fora do ar");
    });
    const g = await getJogo("elden-ring");
    expect(g?.name).toBe("Elden Ring");
    expect(g?.timeToBeat).toBeNull();
  });

  it("sem registro de tempo, timeToBeat é null", async () => {
    igdbQuery.mockImplementation(async (endpoint: string) => (endpoint === "games" ? [fixture] : []));
    await expect(getJogo("elden-ring")).resolves.toMatchObject({ timeToBeat: null });
  });

  it("jogo não encontrado não busca o tempo", async () => {
    igdbQuery.mockResolvedValue([]);
    await getJogo("nao-existe");
    expect(bodiesFor("game_time_to_beats")).toEqual([]);
  });
});

describe("getJogo: fileiras da mesma franquia e do mesmo estúdio", () => {
  const summary = (id: number) => ({ id, slug: `g${id}`, name: `G${id}` });
  const isFranchise = (body: string) => body.includes("franchises =") || body.includes("collections =");
  const isStudio = (body: string) => body.includes("sort total_rating_count desc");

  function mockDetail(
    detail: object,
    rows: { franchise?: () => Promise<unknown[]>; studio?: () => Promise<unknown[]> } = {},
  ) {
    igdbQuery.mockImplementation(async (endpoint: string, body: string) => {
      if (endpoint === "game_time_to_beats") return [];
      if (endpoint === "involved_companies") {
        const games = (await (rows.studio ?? (async () => []))()) as { id: number }[];
        return games.map((g) => ({ game: g.id }));
      }
      if (isFranchise(body)) return (rows.franchise ?? (async () => []))();
      if (isStudio(body)) return (rows.studio ?? (async () => []))();
      return [detail];
    });
  }

  it("consulta a franquia pelos lançamentos mais recentes, sem o próprio jogo", async () => {
    mockDetail(fixture, { franchise: async () => [summary(1), summary(2)] });
    const g = await getJogo("elden-ring");
    const body = bodiesFor("games").find(isFranchise)!;
    expect(body).toContain("franchises = (8190)");
    expect(body).toContain("id != 119133");
    expect(body).toContain("sort first_release_date desc");
    expect(body).toContain("limit 20");
    expect(body).toContain("version_parent = null");
    expect(g?.franchiseGames.map((x) => x.id)).toEqual([1, 2]);
  });

  it("sem franquia, usa a coleção", async () => {
    mockDetail({ ...fixture, franchises: undefined });
    await getJogo("elden-ring");
    expect(bodiesFor("games").find(isFranchise)).toContain("collections = (10964)");
  });

  it("consulta o estúdio pelos mais populares e não repete a franquia nem os extras", async () => {
    mockDetail(fixture, {
      franchise: async () => [summary(1)],
      studio: async () => [summary(1), summary(240009), summary(3)],
    });
    const g = await getJogo("elden-ring");
    const body = bodiesFor("games").find(isStudio)!;
    // 1º acha os jogos que a empresa DESENVOLVEU (mesma entrada company+developer), depois busca esses jogos.
    expect(bodyFor("involved_companies")).toContain("where company = 1012 & developer = true");
    expect(body).toContain("where id = (1,240009,3)");
    expect(body).not.toContain("involved_companies.company");
    expect(body).toContain("sort total_rating_count desc");
    expect(body).toContain("limit 20");
    expect(g?.studioGames.map((x) => x.id)).toEqual([3]);
  });

  it("a franquia não repete os extras", async () => {
    mockDetail(fixture, { franchise: async () => [summary(240009), summary(5)] });
    const g = await getJogo("elden-ring");
    expect(g?.franchiseGames.map((x) => x.id)).toEqual([5]);
  });

  it("se a franquia falhar, só ela some", async () => {
    mockDetail(fixture, {
      franchise: async () => {
        throw new Error("fora do ar");
      },
      studio: async () => [summary(3)],
    });
    const g = await getJogo("elden-ring");
    expect(g?.franchiseGames).toEqual([]);
    expect(g?.studioGames.map((x) => x.id)).toEqual([3]);
  });

  it("se o estúdio falhar, só ele some", async () => {
    mockDetail(fixture, {
      franchise: async () => [summary(5)],
      studio: async () => {
        throw new Error("fora do ar");
      },
    });
    const g = await getJogo("elden-ring");
    expect(g?.studioGames).toEqual([]);
    expect(g?.franchiseGames.map((x) => x.id)).toEqual([5]);
  });

  it("sem série nem estúdio, não faz consultas extras de jogos", async () => {
    mockDetail({ ...fixture, franchises: undefined, collections: undefined, involved_companies: [] });
    await getJogo("elden-ring");
    expect(bodiesFor("games")).toHaveLength(1);
  });

  it("as consultas extras começam juntas", async () => {
    let started = 0;
    let release!: () => void;
    const allStarted = new Promise<void>((r) => (release = r));
    igdbQuery.mockImplementation(async (endpoint: string, body: string) => {
      if (endpoint === "games" && !isFranchise(body) && !isStudio(body)) return [fixture];
      started += 1;
      if (started === 3) release();
      await allStarted;
      return [];
    });
    await expect(getJogo("elden-ring")).resolves.toMatchObject({ name: "Elden Ring" });
  });
});

describe("buscarJogos", () => {
  it("termo curto ou só aspas não chama o IGDB", async () => {
    await expect(buscarJogos("a")).resolves.toEqual([]);
    await expect(buscarJogos('"')).resolves.toEqual([]);
    await expect(buscarJogos("   ")).resolves.toEqual([]);
    expect(igdbQuery).not.toHaveBeenCalled();
  });

  it("escapa o termo e aplica os filtros comuns nas duas consultas", async () => {
    igdbQuery.mockResolvedValue([{ id: 1, slug: "elden-ring", name: "Elden Ring", total_rating_count: 5000 }]);
    const res = await buscarJogos('elden "ring');
    const bodies = igdbQuery.mock.calls.map((c) => c[1] as string);
    expect(bodies[0]).toContain('search "elden ring";');
    expect(bodies[1]).toContain('name ~ *"elden ring"*');
    for (const b of bodies) expect(b).toContain("themes != (42)");
    expect(igdbQuery.mock.calls[0][2]).toEqual({ revalidate: 3600 });
    expect(res.map((g) => g.slug)).toEqual(["elden-ring"]);
  });

  it("pedaço de palavra acha pelo nome; o famoso vem primeiro; no máximo 8", async () => {
    igdbQuery.mockImplementation(async (_e: string, body: string) =>
      body.startsWith("search")
        ? [{ id: 9, slug: "hollow", name: "Hollow", total_rating_count: 2 }]
        : Array.from({ length: 12 }, (_, i) => ({ id: i + 1, slug: `hk-${i + 1}`, name: `Hollow Knight ${i + 1}`, total_rating_count: 1000 - i })),
    );
    const res = await buscarJogos("hollo");
    expect(res).toHaveLength(8);
    expect(res[0].slug).toBe("hk-1");
  });

  it("busca por som: sem nome começando pelo texto, acha pelo som e põe na frente (ioei → Ghost of Yōtei)", async () => {
    igdbQuery.mockImplementation(async (endpoint: string, body: string) => {
      if (endpoint === "popularity_primitives") return [];
      if (body.startsWith("search")) return [{ id: 70, slug: "boieiro", name: "Boieiro", total_rating_count: 3 }];
      if (body.includes("name ~")) return [];
      if (body.startsWith("fields id,name,total_rating_count;"))
        return [
          { id: 1, name: "Ghost of Yōtei", total_rating_count: 900 },
          { id: 2, name: "Hades", total_rating_count: 3000 },
        ];
      if (body.includes("where id = (1)")) return [{ id: 1, slug: "ghost-of-yotei", name: "Ghost of Yōtei" }];
      return [];
    });
    const res = await buscarJogos("ioei");
    expect(res.map((g) => g.slug)).toEqual(["ghost-of-yotei", "boieiro"]);
  });

  it("se só jogos quase sem avaliações começam pelo texto, também procura pelo som", async () => {
    igdbQuery.mockImplementation(async (endpoint: string, body: string) => {
      if (endpoint === "popularity_primitives") return [];
      if (body.startsWith("search")) return [{ id: 70, slug: "rezident", name: "Rezident Evil: It Is Escape", total_rating_count: 1 }];
      if (body.includes("name ~")) return [];
      if (body.startsWith("fields id,name,total_rating_count;")) return [{ id: 3, name: "Resident Evil", total_rating_count: 900 }];
      if (body.includes("where id = (3)")) return [{ id: 3, slug: "resident-evil", name: "Resident Evil" }];
      return [];
    });
    const res = await buscarJogos("rezident evil");
    expect(res.map((g) => g.slug)).toEqual(["rezident", "resident-evil"]);
  });

  it("com nome começando pelo texto, não procura pelo som", async () => {
    igdbQuery.mockResolvedValue([{ id: 1, slug: "hades", name: "Hades", total_rating_count: 3000 }]);
    await buscarJogos("hades");
    expect(igdbQuery.mock.calls.some((c) => String(c[1]).startsWith("fields id,name,total_rating_count;"))).toBe(false);
  });

  it("se a busca por som falhar, fica com a busca normal", async () => {
    igdbQuery.mockImplementation(async (_e: string, body: string) => {
      if (body.startsWith("search")) return [{ id: 70, slug: "boieiro", name: "Boieiro" }];
      if (body.includes("name ~")) return [];
      throw new Error("IGDB");
    });
    expect((await buscarJogos("ioei")).map((g) => g.slug)).toEqual(["boieiro"]);
  });

  it("se uma das consultas falhar, usa a outra", async () => {
    igdbQuery.mockImplementation(async (_e: string, body: string) => {
      if (body.startsWith("search")) throw new Error("IGDB");
      return [{ id: 2, slug: "botw", name: "Zelda BOTW", total_rating_count: 10 }];
    });
    expect((await buscarJogos("zeld")).map((g) => g.slug)).toEqual(["botw"]);
  });
});

describe("getEmBreve", () => {
  it("pede os próximos 180 dias, pelos mais aguardados, com as datas de lançamento", async () => {
    igdbQuery.mockResolvedValue([
      { id: 1, slug: "a", name: "A", first_release_date: 1826668800, release_dates: [{ date: 1826668800, date_format: 0 }] },
    ]);
    const games = await getEmBreve(24, NOW);
    const body = bodyFor("games");
    expect(body).toContain("first_release_date >= 1797897600");
    expect(body).toContain("first_release_date <= 1813449600");
    expect(body).toContain("sort hypes desc");
    expect(body).toContain("limit 24");
    expect(body).toContain("version_parent = null");
    expect(body).toContain("release_dates.date_format");
    expect(games[0].release.precision).toBe("day");
    expect(games[0].slug).toBe("a");
  });
});

describe("getAcabaramDeSair", () => {
  it("usa a janela dos últimos 30 dias até hoje", async () => {
    mockRanking([1, 2, 3]);
    const games = await getAcabaramDeSair(24, NOW);
    const body = bodyFor("games");
    expect(body).toContain("first_release_date >= 1795219200");
    expect(body).toContain("first_release_date < 1797897600");
    expect(games.map((g) => g.id)).toEqual([2, 3, 1]);
  });
});

describe("listas filtradas por plataforma", () => {
  it("Em alta só com jogos de PlayStation", async () => {
    mockRanking([1, 2, 3]);
    await getEmAlta(50, NOW, "playstation");
    expect(bodyFor("games")).toContain("& platforms.platform_family = 1");
  });

  it("Em breve e Acabaram de sair também filtram", async () => {
    igdbQuery.mockResolvedValue([]);
    await getEmBreve(24, NOW, "pc");
    expect(bodyFor("games")).toContain("& platforms = (6,14,3)");
    igdbQuery.mockReset();
    mockRanking([1]);
    await getAcabaramDeSair(24, NOW, "nintendo");
    expect(bodyFor("games")).toContain("& platforms.platform_family = 5");
  });

  it("sem plataforma, a consulta não muda", async () => {
    mockRanking([1, 2, 3]);
    await getEmAlta(50, NOW);
    expect(bodyFor("games")).not.toContain("platform_family =");
  });
});

describe("explorarJogos", () => {
  const NOW2 = new Date("2026-12-22T12:00:00Z");
  const many = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1, slug: `j${i}`, name: `J${i}` }));

  it("sem texto: filtros, populares, 31 por vez e página", async () => {
    igdbQuery.mockResolvedValue(many(31));
    const r = await explorarJogos(parseFilters({ nota: "80", pagina: "2" }, NOW2), NOW2);
    const body = bodyFor("games");
    expect(body).toContain("where total_rating >= 80 & themes != (42)");
    expect(body).toContain("sort total_rating_count desc");
    expect(body).toContain("limit 31");
    expect(body).toContain("offset 30");
    expect(r.games).toHaveLength(30);
    expect(r.hasMore).toBe(true);
    expect(igdbQuery.mock.calls[0][2]).toEqual({ revalidate: 3600 });
  });

  it("ordem por nota e por recentes", async () => {
    igdbQuery.mockResolvedValue([]);
    await explorarJogos(parseFilters({ ordem: "nota" }, NOW2), NOW2);
    expect(bodyFor("games")).toContain("total_rating_count >= 5");
    expect(bodyFor("games")).toContain("sort total_rating desc");
    igdbQuery.mockReset().mockResolvedValue([]);
    await explorarJogos(parseFilters({ ordem: "recentes" }, NOW2), NOW2);
    expect(bodyFor("games")).toContain("first_release_date <= 1797984000");
    expect(bodyFor("games")).toContain("sort first_release_date desc");
  });

  it("com texto: busca do IGDB + nome contém, juntas e com os filtros nas duas", async () => {
    igdbQuery.mockImplementation(async (_e: string, body: string) =>
      body.startsWith("search")
        ? [{ id: 1, slug: "zelda-1", name: "The Legend of Zelda", total_rating_count: 50 }]
        : [{ id: 2, slug: "botw", name: "The Legend of Zelda: Breath of the Wild", total_rating_count: 3000 }, { id: 1, slug: "zelda-1", name: "The Legend of Zelda", total_rating_count: 50 }],
    );
    const r = await explorarJogos(parseFilters({ q: "zeld", ordem: "nota", plataforma: "pc" }, NOW2), NOW2);
    const bodies = igdbQuery.mock.calls.filter((c) => c[0] === "games").map((c) => c[1] as string);
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toContain('search "zeld";');
    expect(bodies[0]).not.toContain("sort ");
    expect(bodies[1]).toContain('name ~ *"zeld"*');
    expect(bodies[1]).toContain("sort total_rating_count desc");
    for (const b of bodies) expect(b).toContain("platforms.platform_family");
    expect(r.games.map((g) => g.slug)).toEqual(["botw", "zelda-1"]);
    expect(r.hasMore).toBe(false);
  });

  it("com texto: pagina a lista juntada", async () => {
    const rows = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, slug: `j${i + 1}`, name: `Jogo ${i + 1}`, total_rating_count: 100 - i }));
    igdbQuery.mockImplementation(async (_e: string, body: string) => (body.startsWith("search") ? rows.slice(0, 20) : rows.slice(10)));
    const p1 = await explorarJogos(parseFilters({ q: "jogo" }, NOW2), NOW2);
    expect(p1.games).toHaveLength(30);
    expect(p1.hasMore).toBe(true);
    const p2 = await explorarJogos(parseFilters({ q: "jogo", pagina: "2" }, NOW2), NOW2);
    expect(p2.games.map((g) => g.slug)).toEqual(rows.slice(30).map((r) => r.slug));
    expect(p2.hasMore).toBe(false);
  });
});

describe("getJogosPorSlugs", () => {
  beforeEach(() => {
    igdbQuery.mockReset();
  });

  it("busca todos de uma vez e devolve na ordem pedida", async () => {
    igdbQuery.mockResolvedValue([{ id: 2, slug: "hades", name: "Hades" }, { id: 1, slug: "elden-ring", name: "Elden Ring" }]);
    const games = await getJogosPorSlugs(["elden-ring", "hades", "sumiu"]);
    const body = bodyFor("games");
    expect(body).toContain('where slug = ("elden-ring","hades","sumiu")');
    expect(body).toContain("limit 100");
    expect(games.map((g) => g.slug)).toEqual(["elden-ring", "hades"]);
  });

  it("lista vazia não consulta", async () => {
    expect(await getJogosPorSlugs([])).toEqual([]);
    expect(igdbQuery).not.toHaveBeenCalled();
  });
});

describe("sortearJogo", () => {
  const NOW3 = new Date("2026-12-22T12:00:00Z");
  beforeEach(() => {
    igdbQuery.mockReset();
  });

  it("sem filtros sorteia entre os bem avaliados", async () => {
    igdbQuery.mockResolvedValue([{ slug: "a" }, { slug: "b" }, { slug: "c" }, { slug: "d" }]);
    expect(await sortearJogo(parseFilters({}, NOW3), NOW3, () => 0.6)).toBe("c");
    const body = bodyFor("games");
    expect(body).toContain("total_rating >= 75");
    expect(body).toContain("total_rating_count >= 20");
    expect(body).toContain("sort total_rating_count desc");
    expect(body).toContain("limit 500");
  });

  it("com filtros usa os filtros, sem o padrão de nota", async () => {
    igdbQuery.mockResolvedValue([{ slug: "x" }]);
    expect(await sortearJogo(parseFilters({ plataforma: "nintendo", pt: "1" }, NOW3), NOW3, () => 0.99)).toBe("x");
    const body = bodyFor("games");
    expect(body).toContain("platforms.platform_family = 5");
    expect(body).not.toContain("total_rating >= 75");
  });

  it("pelo gosto: estilos dos jogos, sem os que a pessoa já tem, e com nota mínima", async () => {
    igdbQuery.mockResolvedValue([{ slug: "dead-cells" }]);
    const taste = { genreIds: [8, 12, 25], exclude: ["hades", "celeste"] };
    expect(await sortearJogo(parseFilters({ plataforma: "pc" }, NOW3), NOW3, () => 0, taste)).toBe("dead-cells");
    expect(igdbQuery).toHaveBeenCalledTimes(1);
    const body = bodyFor("games");
    expect(body).toContain("genres = [8,12]");
    expect(body).toContain('slug != ("hades","celeste")');
    expect(body).toContain("total_rating >= 70");
    expect(body).toContain("platforms = (6,14,3)");
  });

  it("pelo gosto: sem jogo com os dois estilos principais, aceita qualquer um dos três", async () => {
    igdbQuery.mockResolvedValueOnce([]).mockResolvedValueOnce([{ slug: "celeste" }]);
    const taste = { genreIds: [8, 12, 25], exclude: [] };
    expect(await sortearJogo(parseFilters({}, NOW3), NOW3, () => 0, taste)).toBe("celeste");
    expect(igdbQuery.mock.calls[1][1]).toContain("genres = (8,12,25)");
  });

  it("com texto usa search e não usa sort", async () => {
    igdbQuery.mockResolvedValue([{ slug: "zelda" }]);
    await sortearJogo(parseFilters({ q: "zelda" }, NOW3), NOW3, () => 0);
    const body = bodyFor("games");
    expect(body).toContain('search "zelda"');
    expect(body).not.toContain("sort ");
  });

  it("sem resultados dá null", async () => {
    igdbQuery.mockResolvedValue([]);
    expect(await sortearJogo(parseFilters({}, NOW3), NOW3, () => 0.5)).toBeNull();
  });
});

describe("gostoDosJogos", () => {
  beforeEach(() => {
    igdbQuery.mockReset();
  });

  it("os 3 estilos que mais se repetem (Aventura e Indie, genéricos, ficam de fora), e os jogos para excluir", async () => {
    igdbQuery.mockResolvedValue([
      { slug: "hades", genres: [12, 31, 32, 25] },
      { slug: "celeste", genres: [31, 32, 8] },
      { slug: "dead-cells", genres: [31, 32, 8, 12] },
      { slug: "zelda", genres: "x" },
    ]);
    expect(await gostoDosJogos(["hades", "celeste", "dead-cells", "zelda"])).toEqual({
      genreIds: [12, 8, 25],
      exclude: ["hades", "celeste", "dead-cells", "zelda"],
    });
    const body = bodyFor("games");
    expect(body).toContain('where slug = ("hades","celeste","dead-cells","zelda")');
    expect(body).toContain("fields slug,genres");
  });

  it("só com estilos genéricos, usa eles", async () => {
    igdbQuery.mockResolvedValue([{ slug: "a", genres: [31, 32] }, { slug: "b", genres: [31] }]);
    expect((await gostoDosJogos(["a", "b"])).genreIds).toEqual([31, 32]);
  });

  it("sem jogos não consulta", async () => {
    expect(await gostoDosJogos([])).toEqual({ genreIds: [], exclude: [] });
    expect(igdbQuery).not.toHaveBeenCalled();
  });
});

describe("getJogosComLojas", () => {
  beforeEach(() => {
    igdbQuery.mockReset();
  });

  it("junta os ids do IGDB e os da Steam e devolve cada jogo com as lojas", async () => {
    igdbQuery.mockImplementation(async (endpoint: string) => {
      if (endpoint === "external_games") return [{ game: 77 }, { game: 1 }, { game: "x" }];
      return [
        { id: 1, slug: "hades--1", name: "Hades", websites: [{ type: 13, url: "https://store.steampowered.com/app/1145360" }] },
        { id: 77, slug: "rdr2", name: "Red Dead Redemption 2", external_games: [{ external_game_source: 1, uid: "1174180" }] },
      ];
    });
    const out = await getJogosComLojas([1, 2], [1174180, 1145360]);
    expect(bodyFor("external_games")).toContain('uid = ("1174180","1145360")');
    expect(bodyFor("external_games")).toContain("external_game_source = 1");
    const body = bodyFor("games");
    expect(body).toContain("where id = (1,2,77)");
    expect(body).toContain("websites.type");
    expect(body).toContain("themes != (42)");
    expect(out.map((g) => [g.game.slug, g.storeIds.steam])).toEqual([["hades--1", 1145360], ["rdr2", 1174180]]);
  });

  it("sem ids não consulta", async () => {
    expect(await getJogosComLojas([], [])).toEqual([]);
    expect(igdbQuery).not.toHaveBeenCalled();
  });
});

describe("busca: incluso no Game Pass", () => {
  const NOW4 = new Date("2026-12-22T12:00:00Z");
  beforeEach(() => {
    igdbQuery.mockReset();
    getGamePassIds.mockReset();
  });

  it("limita aos jogos do Game Pass (pelo id da Microsoft no IGDB)", async () => {
    getGamePassIds.mockResolvedValue(["9NBLGGH4R315", "9P3J32CTXLRZ"]);
    igdbQuery.mockImplementation(async (endpoint: string) => (endpoint === "external_games" ? [{ game: 5 }, { game: 6 }, { game: 5 }] : [{ id: 5, slug: "halo", name: "Halo" }]));
    const out = await explorarJogos(parseFilters({ gp: "1" }, NOW4), NOW4);
    expect(bodyFor("external_games")).toContain('external_game_source = 11 & uid = ("9NBLGGH4R315","9P3J32CTXLRZ")');
    expect(bodyFor("games")).toContain("id = (5,6)");
    expect(out.games.map((g) => g.slug)).toEqual(["halo"]);
  });

  it("sem a lista do Game Pass, nenhum resultado", async () => {
    getGamePassIds.mockResolvedValue([]);
    expect(await explorarJogos(parseFilters({ gp: "1" }, NOW4), NOW4)).toEqual({ games: [], hasMore: false });
    expect(igdbQuery).not.toHaveBeenCalled();
  });
});

describe("getCooperativos", () => {
  it("cooperativos já lançados, pela popularidade", async () => {
    igdbQuery.mockReset();
    mockRanking([1, 2, 3]);
    const out = await getCooperativos(2, new Date("2026-12-21T00:00:00Z"));
    const body = igdbQuery.mock.calls.find((c) => c[0] === "games" && String(c[1]).includes("game_modes"))?.[1] as string;
    expect(body).toContain("game_modes = (3)");
    expect(body).toContain("first_release_date <");
    expect(out.map((g) => g.id)).toEqual([2, 3]);
  });
});

describe("getMelhoresDaPlataforma", () => {
  beforeEach(() => {
    igdbQuery.mockReset();
  });

  it("mais bem avaliados da plataforma, já lançados e com muitas avaliações", async () => {
    igdbQuery.mockResolvedValue([{ id: 1, slug: "a", name: "A" }, { id: 2, slug: "", name: "Sem slug" }]);
    const games = await getMelhoresDaPlataforma("nintendo", 12, NOW);
    const body = bodyFor("games");
    expect(body).toContain("platforms.platform_family = 5");
    expect(body).toContain("total_rating_count >= 100");
    expect(body).toMatch(/first_release_date < \d+/);
    expect(body).toContain("sort total_rating desc");
    expect(body).toContain("limit 12");
    expect(games.map((g) => g.slug)).toEqual(["a"]);
  });
});

describe("getFranquia", () => {
  beforeEach(() => {
    igdbQuery.mockReset();
  });

  const ts = (y: number) => Date.UTC(y, 0, 1) / 1000;

  it("procura primeiro a coleção pelo slug e separa os principais (10+ avaliações) dos outros, em ordem de lançamento", async () => {
    igdbQuery.mockImplementation(async (endpoint: string) => {
      if (endpoint === "collections") return [{ id: 7, name: "The Legend of Zelda", slug: "the-legend-of-zelda" }];
      if (endpoint === "games")
        return [
          { id: 1, slug: "zelda", name: "The Legend of Zelda", first_release_date: ts(1986), total_rating_count: 300 },
          { id: 2, slug: "bs-zelda", name: "BS Zelda", first_release_date: ts(1995), total_rating_count: 3 },
          { id: 3, slug: "totk", name: "Tears of the Kingdom", first_release_date: ts(2023), total_rating_count: 500 },
          { id: 4, slug: "", name: "Sem slug", first_release_date: ts(2000), total_rating_count: 50 },
        ];
      return [];
    });
    const f = await getFranquia("the-legend-of-zelda", NOW);
    expect(igdbQuery.mock.calls[0][1]).toContain('where slug = "the-legend-of-zelda"');
    const g = bodyFor("games");
    expect(g).toContain("collections = (7)");
    expect(g).toContain("sort first_release_date asc");
    expect(f).toMatchObject({ name: "The Legend of Zelda", slug: "the-legend-of-zelda" });
    expect(f!.main.map((x) => x.slug)).toEqual(["zelda", "totk"]);
    expect(f!.others.map((x) => x.slug)).toEqual(["bs-zelda"]);
  });

  it("sem coleção com esse slug (ou sem jogos nela), usa a franquia", async () => {
    igdbQuery.mockImplementation(async (endpoint: string, body: string) => {
      if (endpoint === "collections") return [];
      if (endpoint === "franchises") return [{ id: 9, name: "Call of Duty", slug: "call-of-duty" }];
      if (endpoint === "games" && body.includes("franchises = (9)")) return [{ id: 1, slug: "cod", name: "Call of Duty", first_release_date: ts(2003), total_rating_count: 99 }];
      return [];
    });
    const f = await getFranquia("call-of-duty", NOW);
    expect(f?.main.map((x) => x.slug)).toEqual(["cod"]);
  });

  it("jogo que ainda não saiu entra nos principais mesmo sem avaliações", async () => {
    igdbQuery.mockImplementation(async (endpoint: string) => {
      if (endpoint === "collections") return [{ id: 7, name: "X", slug: "x" }];
      return [{ id: 1, slug: "novo", name: "Novo", first_release_date: ts(2028), total_rating_count: 0 }];
    });
    expect((await getFranquia("x", NOW))?.main.map((g) => g.slug)).toEqual(["novo"]);
  });

  it("slug inválido ou desconhecido: null, sem consultar jogos", async () => {
    igdbQuery.mockResolvedValue([]);
    expect(await getFranquia("x\" & id = 1", NOW)).toBeNull();
    expect(igdbQuery).not.toHaveBeenCalled();
    expect(await getFranquia("nao-existe", NOW)).toBeNull();
    expect(bodiesFor("games")).toEqual([]);
  });
});

describe("getMelhoresDoAno", () => {
  beforeEach(() => {
    igdbQuery.mockReset();
  });

  it("lançados no ano (UTC), com avaliações suficientes, pela nota", async () => {
    igdbQuery.mockResolvedValue([{ id: 1, slug: "a", name: "A" }]);
    const games = await getMelhoresDoAno(2025, 50);
    const body = bodyFor("games");
    expect(body).toContain(`first_release_date >= ${Date.UTC(2025, 0, 1) / 1000}`);
    expect(body).toContain(`first_release_date < ${Date.UTC(2026, 0, 1) / 1000}`);
    expect(body).toContain("total_rating_count >= 50");
    expect(body).toContain("sort total_rating desc");
    expect(body).toContain("limit 50");
    expect(games.map((g) => g.slug)).toEqual(["a"]);
  });
});
