import { afterEach, describe, expect, it, vi } from "vitest";
import { cheapest, formatBRL, getPrecos } from "../precos";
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
});
