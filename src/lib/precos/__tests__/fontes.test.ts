import { describe, expect, it } from "vitest";
import { parseAppStore, parseGog, parseNintendoNsuid, parseNintendoPrice, parsePlayStation, parseSteam, parseXbox } from "../fontes";

describe("Steam", () => {
  it("lê preço com desconto", () => {
    const json = { "1245620": { success: true, data: { price_overview: { currency: "BRL", initial: 27450, final: 17842, discount_percent: 35 } } } };
    expect(parseSteam(json, 1245620)).toEqual({
      store: "steam", label: "Steam", url: "https://store.steampowered.com/app/1245620", final: 17842, initial: 27450, discountPercent: 35, free: false,
    });
  });
  it("jogo grátis", () => {
    expect(parseSteam({ "570": { success: true, data: { is_free: true } } }, 570)).toMatchObject({ free: true, final: 0 });
  });
  it("sem sucesso, outra moeda ou formato estranho dá null", () => {
    expect(parseSteam({ "1": { success: false } }, 1)).toBeNull();
    expect(parseSteam({ "1": { success: true, data: { price_overview: { currency: "USD", initial: 1, final: 1 } } } }, 1)).toBeNull();
    expect(parseSteam("lixo", 1)).toBeNull();
    expect(parseSteam({ "1": { success: true, data: [] } }, 1)).toBeNull();
  });
});

describe("GOG", () => {
  it("lê o preço em centavos", () => {
    const json = { _embedded: { prices: [{ currency: { code: "BRL" }, basePrice: "4999 BRL", finalPrice: "2499 BRL" }] } };
    expect(parseGog(json, "https://www.gog.com/en/game/stardew_valley")).toEqual({
      store: "gog", label: "GOG", url: "https://www.gog.com/en/game/stardew_valley", final: 2499, initial: 4999, discountPercent: 50, free: false,
    });
  });
  it("preço zerado dá null", () => {
    expect(parseGog({ _embedded: { prices: [{ currency: { code: "BRL" }, basePrice: "0 BRL", finalPrice: "0 BRL" }] } }, "https://www.gog.com/x")).toBeNull();
  });
  it("formato estranho dá null", () => {
    expect(parseGog({ _embedded: { prices: [] } }, "https://www.gog.com/x")).toBeNull();
    expect(parseGog({ _embedded: { prices: [{ currency: { code: "BRL" }, basePrice: "x", finalPrice: "y" }] } }, "https://www.gog.com/x")).toBeNull();
  });
});

describe("Xbox", () => {
  const json = (list: number, msrp: number) => ({
    Products: [{ DisplaySkuAvailabilities: [{ Availabilities: [{ OrderManagementData: { Price: { CurrencyCode: "BRL", ListPrice: list, MSRP: msrp } } }] }] }],
  });
  it("lê preço e desconto", () => {
    expect(parseXbox(json(194.93, 299.9), "9P3J32CTXLRZ")).toEqual({
      store: "xbox", label: "Xbox", url: "https://www.xbox.com/pt-BR/games/store/-/9P3J32CTXLRZ", final: 19493, initial: 29990, discountPercent: 35, free: false,
    });
  });
  it("preço zerado (sem venda) e formato estranho dão null", () => {
    expect(parseXbox(json(0, 0), "X")).toBeNull();
    expect(parseXbox({ Products: [] }, "X")).toBeNull();
  });
});

describe("PlayStation", () => {
  it("lê o primeiro preço em reais da página", () => {
    const html = `<script>{"price":{"basePrice":"R$299,90","discountedPrice":"R$194,93","basePriceValue":29990,"discountedValue":19493,"currencyCode":"BRL","isFree":false}}</script>`;
    expect(parsePlayStation(html, "10000333")).toEqual({
      store: "playstation", label: "PlayStation Store", url: "https://store.playstation.com/pt-br/concept/10000333", final: 19493, initial: 29990, discountPercent: 35, free: false,
    });
  });
  it("grátis e página sem preço", () => {
    expect(parsePlayStation(`"basePriceValue":0,"discountedValue":0,"currencyCode":"BRL","isFree":true`, "1")).toMatchObject({ free: true });
    expect(parsePlayStation("<html>nada</html>", "1")).toBeNull();
  });
  it("pula a oferta do PS Plus (R$ 0 para assinantes) e usa a oferta normal", () => {
    const plus = `"basePriceValue":11490,"discountedValue":0,"currencyCode":"BRL","qualifications":[{"__typename":"Qualification","type":"ENTITLEMENT_IN_CART","value":"SUB001"}],"applicability":"APPLICABLE","isFree":false,"isTiedToSubscription":false`;
    const normal = `"basePriceValue":16990,"discountedValue":8495,"currencyCode":"BRL","qualifications":[],"applicability":"APPLICABLE","isFree":false,"isTiedToSubscription":false`;
    expect(parsePlayStation(`{${plus}},{${normal}}`, "1")).toMatchObject({ final: 8495, initial: 16990, discountPercent: 50 });
    expect(parsePlayStation(`{${plus}}`, "1")).toBeNull();
    const tied = `"basePriceValue":5000,"discountedValue":1000,"currencyCode":"BRL","qualifications":[],"isFree":false,"isTiedToSubscription":true`;
    expect(parsePlayStation(`{${tied}},{${normal}}`, "1")).toMatchObject({ final: 8495 });
  });

  it("zerado sem isFree (ainda não está à venda) dá null", () => {
    expect(parsePlayStation(`"basePriceValue":0,"discountedValue":0,"currencyCode":"BRL","isFree":false`, "1")).toBeNull();
  });
});

describe("Nintendo", () => {
  it("acha o nsuid das Américas na página", () => {
    expect(parseNintendoNsuid(`{"nsuid":"70050000056960"},{"nsuid":"70010000063714"}`)).toBe("70010000063714");
    expect(parseNintendoNsuid("<html/>")).toBeNull();
  });
  it("lê o preço normal e o promocional", () => {
    const url = "https://www.nintendo.com/pt-br/store/products/zelda/";
    const base = { title_id: 70010000063714, sales_status: "onsale", regular_price: { amount: "R$ 389,90", currency: "BRL", raw_value: "389.9" } };
    expect(parseNintendoPrice({ prices: [base] }, url)).toEqual({
      store: "nintendo", label: "Nintendo eShop", url, final: 38990, initial: 38990, discountPercent: 0, free: false,
    });
    expect(parseNintendoPrice({ prices: [{ ...base, discount_price: { currency: "BRL", raw_value: "194.95" } }] }, url)).toMatchObject({ final: 19495, discountPercent: 50 });
    expect(parseNintendoPrice({ prices: [{ title_id: 1, sales_status: "not_found" }] }, url)).toBeNull();
    expect(parseNintendoPrice({ prices: [{ ...base, regular_price: { currency: "BRL", raw_value: "0" } }] }, url)).toBeNull();
  });
});

describe("App Store", () => {
  it("lê o preço; zerado dá null", () => {
    const r = (price: number) => ({ resultCount: 1, results: [{ price, currency: "BRL", trackViewUrl: "https://apps.apple.com/br/app/x/id1?uo=4" }] });
    expect(parseAppStore(r(29.9))).toEqual({
      store: "app-store", label: "App Store", url: "https://apps.apple.com/br/app/x/id1", final: 2990, initial: 2990, discountPercent: 0, free: false,
    });
    expect(parseAppStore(r(0))).toBeNull();
    expect(parseAppStore({ resultCount: 0, results: [] })).toBeNull();
  });
});
