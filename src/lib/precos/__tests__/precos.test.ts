import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (fn: (...a: unknown[]) => unknown) => fn }));
import { cheapest, formatBRL, getPrecos, nintendoBrUrl } from "../precos";
import { parseBRL } from "../formato";
import type { StorePrice } from "../types";

const price = (store: StorePrice["store"], final: number, free = false): StorePrice => ({ store, label: store, url: "https://x", final, initial: final, discountPercent: 0, free });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cheapest", () => {
  it("menor preço com empate; grátis ganha; lista vazia não destaca", () => {
    expect([...cheapest([price("steam", 100), price("gog", 100), price("xbox", 200)])]).toEqual(["steam", "gog"]);
    expect([...cheapest([price("steam", 100), price("app-store", 0, true)])]).toEqual(["app-store"]);
    expect(cheapest([]).size).toBe(0);
  });
});

describe("parseBRL", () => {
  it("lê valores em reais como a pessoa digita", () => {
    expect(parseBRL("50")).toBe(5000);
    expect(parseBRL("49,90")).toBe(4990);
    expect(parseBRL(" R$ 1.299,90 ")).toBe(129990);
    expect(parseBRL("49.9")).toBe(4990);
    expect(parseBRL("")).toBeNull();
    expect(parseBRL("abc")).toBeUndefined();
    expect(parseBRL("0")).toBeUndefined();
    expect(parseBRL("100000")).toBeUndefined();
  });
});

describe("formatBRL", () => {
  it("formata em reais", () => {
    expect(formatBRL(17842).replace(/\s/g, " ")).toBe("R$ 178,42");
  });
});

describe("getPrecos", () => {
  it("uma loja que falha não derruba as outras, e a ordem é fixa", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.includes("steampowered")) throw new Error("fora do ar");
        if (url.includes("gog.com")) return new Response(JSON.stringify({ _embedded: { prices: [{ currency: { code: "BRL" }, basePrice: "2499 BRL", finalPrice: "2499 BRL" }] } }));
        if (url.includes("displaycatalog"))
          return new Response(JSON.stringify({ Products: [{ DisplaySkuAvailabilities: [{ Availabilities: [{ OrderManagementData: { Price: { CurrencyCode: "BRL", ListPrice: 50, MSRP: 50 } } }] }] }] }));
        return new Response("nada", { status: 404 });
      }),
    );
    const prices = await getPrecos({ steam: 1, gog: "2", gogUrl: "https://www.gog.com/en/game/x", xbox: "ABCDEFGHIJKL", playstation: "3", nintendoUrl: null, appStore: null });
    expect(prices.map((p) => p.store)).toEqual(["gog", "xbox"]);
  });

  it("sem ids não consulta nada", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await getPrecos({ steam: null, gog: null, gogUrl: null, xbox: null, playstation: null, nintendoUrl: null, appStore: null })).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("as lojas são consultadas sem o cache do fetch (só preço válido vai para o cache)", async () => {
    const fetchMock = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    await getPrecos({ steam: 1, gog: null, gogUrl: null, xbox: null, playstation: null, nintendoUrl: null, appStore: null });
    expect(fetchMock).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ cache: "no-store" }));
  });
});

describe("Steam grátis", () => {
  it("pede o campo is_free à Steam (com só price_overview, jogo grátis vem vazio)", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ "570": { success: true, data: { is_free: true } } })));
    vi.stubGlobal("fetch", fetchMock);
    const prices = await getPrecos({ steam: 570, gog: null, gogUrl: null, xbox: null, playstation: null, nintendoUrl: null, appStore: null });
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toContain("filters=basic,price_overview");
    expect(prices[0]).toMatchObject({ store: "steam", free: true });
  });
});

describe("nova tentativa", () => {
  it("tenta de novo uma vez quando o pedido trava; erro HTTP não repete", async () => {
    const steamBody = JSON.stringify({ "1": { success: true, data: { price_overview: { currency: "BRL", initial: 100, final: 100 } } } });
    const fetchMock = vi.fn().mockRejectedValueOnce(new DOMException("timeout", "TimeoutError")).mockResolvedValueOnce(new Response(steamBody));
    vi.stubGlobal("fetch", fetchMock);
    const ids = { steam: 1, gog: null, gogUrl: null, xbox: null, playstation: null, nintendoUrl: null, appStore: null };
    expect((await getPrecos(ids)).map((p) => p.store)).toEqual(["steam"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const http = vi.fn(async () => new Response("", { status: 503 }));
    vi.stubGlobal("fetch", http);
    expect(await getPrecos(ids)).toEqual([]);
    expect(http).toHaveBeenCalledTimes(1);
  });
});

describe("nintendoBrUrl", () => {
  it("leva os links da Nintendo para a loja brasileira", () => {
    expect(nintendoBrUrl("https://www.nintendo.com/store/products/zelda-switch/")).toBe("https://www.nintendo.com/pt-br/store/products/zelda-switch/");
    expect(nintendoBrUrl("https://www.nintendo.com/us/store/products/zelda-switch/")).toBe("https://www.nintendo.com/pt-br/store/products/zelda-switch/");
    expect(nintendoBrUrl("https://www.nintendo.com/games/detail/stardew-valley-switch/")).toBe("https://www.nintendo.com/pt-br/store/products/stardew-valley-switch/");
});
  });
