import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ unstable_cache: (fn: (...a: unknown[]) => unknown) => fn }));
const getEmAlta = vi.fn();
const getSemprePopulares = vi.fn();
const getJogosComLojas = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({
  getEmAlta: (...a: unknown[]) => getEmAlta(...a),
  getSemprePopulares: (...a: unknown[]) => getSemprePopulares(...a),
  getJogosComLojas: (...a: unknown[]) => getJogosComLojas(...a),
}));
const getPrecos = vi.fn();
vi.mock("../precos", () => ({ getPrecos: (...a: unknown[]) => getPrecos(...a) }));

import { getPromocoes, parseSteamSpecials } from "../promocoes";
import { filterDeals } from "../promocoesFiltro";
import type { StorePrice } from "../types";

const game = (id: number, slug: string) => ({ id, slug, name: slug, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [] });
const ids = (steam: number | null) => ({ steam, gog: null, gogUrl: null, xbox: null, playstation: null, nintendoUrl: null, appStore: null });
const price = (store: StorePrice["store"], final: number, initial: number): StorePrice => ({
  store, label: store, url: "https://x", final, initial, discountPercent: initial > final ? Math.round((1 - final / initial) * 100) : 0, free: false,
});

beforeEach(() => {
  for (const f of [getEmAlta, getSemprePopulares, getJogosComLojas, getPrecos]) f.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parseSteamSpecials", () => {
  it("ids dos destaques com desconto, em reais", () => {
    const json = { specials: { items: [
      { id: 1174180, discounted: true, currency: "BRL" },
      { id: 5, discounted: false, currency: "BRL" },
      { id: 6, discounted: true, currency: "USD" },
      { id: "x", discounted: true, currency: "BRL" },
    ] } };
    expect(parseSteamSpecials(json)).toEqual([1174180]);
    expect(parseSteamSpecials(null)).toEqual([]);
  });
});

describe("getPromocoes", () => {
  it("jogos populares e destaques da Steam; só preços com desconto; sem desconto fica de fora", async () => {
    getEmAlta.mockResolvedValue([game(1, "hades")]);
    getSemprePopulares.mockResolvedValue([game(2, "celeste"), game(1, "hades")]);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ specials: { items: [{ id: 99, discounted: true, currency: "BRL" }] } }))));
    getJogosComLojas.mockResolvedValue([
      { game: game(1, "hades"), storeIds: ids(1) },
      { game: game(2, "celeste"), storeIds: ids(2) },
    ]);
    getPrecos.mockImplementation(async (s: { steam: number }) =>
      s.steam === 1 ? [price("steam", 2500, 10000), price("xbox", 5000, 5000)] : [price("steam", 3000, 3000)],
    );
    const deals = await getPromocoes();
    expect(getJogosComLojas).toHaveBeenCalledWith([1, 2], [99]);
    expect(deals).toEqual([{ game: game(1, "hades"), prices: [price("steam", 2500, 10000)] }]);
  });

  it("Steam fora do ar não impede as outras", async () => {
    getEmAlta.mockResolvedValue([game(1, "hades")]);
    getSemprePopulares.mockRejectedValue(new Error("IGDB"));
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("rede"); }));
    getJogosComLojas.mockResolvedValue([{ game: game(1, "hades"), storeIds: ids(1) }]);
    getPrecos.mockResolvedValue([price("steam", 2500, 10000)]);
    expect(await getPromocoes()).toHaveLength(1);
    expect(getJogosComLojas).toHaveBeenCalledWith([1], []);
  });

  it("nenhuma promoção dá lista vazia (sem erro)", async () => {
    getEmAlta.mockResolvedValue([]);
    getSemprePopulares.mockResolvedValue([]);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}")));
    getJogosComLojas.mockResolvedValue([]);
    expect(await getPromocoes()).toEqual([]);
  });
});

describe("filterDeals", () => {
  const deals = [
    { game: game(1, "a"), prices: [price("steam", 5000, 10000), price("playstation", 2000, 10000)] },
    { game: game(2, "b"), prices: [price("xbox", 1000, 2000)] },
    { game: game(3, "c"), prices: [price("gog", 9000, 30000)] },
  ];

  it("por plataforma, mostra a melhor oferta dela", () => {
    const pc = filterDeals(deals, "pc", "desconto");
    expect(pc.map((d) => [d.game.slug, d.best.store])).toEqual([["c", "gog"], ["a", "steam"]]);
    expect(filterDeals(deals, "nintendo", "desconto")).toEqual([]);
  });

  it("vários consoles: só as lojas deles, com a melhor oferta entre elas", () => {
    const mine = filterDeals(deals, ["playstation", "xbox"], "desconto");
    expect(mine.map((d) => [d.game.slug, d.best.store])).toEqual([["a", "playstation"], ["b", "xbox"]]);
    expect(filterDeals(deals, [], "desconto")).toHaveLength(3);
  });

  it("todas: maior desconto primeiro, ou menor preço primeiro", () => {
    expect(filterDeals(deals, null, "desconto").map((d) => d.game.slug)).toEqual(["a", "c", "b"]);
    expect(filterDeals(deals, null, "preco").map((d) => [d.game.slug, d.best.final])).toEqual([["b", 1000], ["a", 2000], ["c", 9000]]);
  });
});
