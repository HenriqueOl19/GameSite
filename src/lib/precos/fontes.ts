import type { PriceStore, StorePrice } from "./types";

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw | null => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Raw) : null);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const int = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : null);
const reais = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
};

const LABEL: Record<PriceStore, string> = {
  steam: "Steam",
  gog: "GOG",
  xbox: "Xbox",
  playstation: "PlayStation Store",
  nintendo: "Nintendo eShop",
  "app-store": "App Store",
};

/**
 * Monta o preço; o desconto é calculado (as lojas nem sempre informam).
 * Preço zerado só vale como "Grátis" quando a loja diz que é grátis: zerado sem isso
 * costuma ser jogo ainda sem venda, então fica sem preço.
 */
function make(store: PriceStore, url: string, final: number, initial: number, free = false): StorePrice | null {
  const base = Math.max(initial, final);
  if (base === 0 && !free) return null;
  const isFree = free;
  return {
    store,
    label: LABEL[store],
    url,
    final: isFree ? 0 : final,
    initial: isFree ? 0 : base,
    discountPercent: !isFree && base > final ? Math.round((1 - final / base) * 100) : 0,
    free: isFree,
  };
}

export function parseSteam(json: unknown, appId: number): StorePrice | null {
  const entry = obj(obj(json)?.[String(appId)]);
  const data = obj(entry?.data);
  if (entry?.success !== true || !data) return null;
  const url = `https://store.steampowered.com/app/${appId}`;
  if (data.is_free === true) return make("steam", url, 0, 0, true);
  const p = obj(data.price_overview);
  const final = int(p?.final);
  const initial = int(p?.initial);
  if (!p || p.currency !== "BRL" || final === null || initial === null) return null;
  return make("steam", url, final, initial);
}

export function parseGog(json: unknown, url: string): StorePrice | null {
  const p = obj(arr(obj(obj(json)?._embedded)?.prices)[0]);
  if (obj(p?.currency)?.code !== "BRL") return null;
  const cents = (v: unknown) => {
    const m = typeof v === "string" ? v.match(/^(\d+) BRL$/) : null;
    return m ? Number(m[1]) : null;
  };
  const final = cents(p?.finalPrice);
  const initial = cents(p?.basePrice);
  return final === null || initial === null ? null : make("gog", url, final, initial);
}

export function parseXbox(json: unknown, bigId: string): StorePrice | null {
  const product = obj(arr(obj(json)?.Products)[0]);
  for (const sku of arr(product?.DisplaySkuAvailabilities)) {
    for (const av of arr(obj(sku)?.Availabilities)) {
      const price = obj(obj(obj(av)?.OrderManagementData)?.Price);
      if (price?.CurrencyCode !== "BRL") continue;
      const final = reais(price.ListPrice);
      const initial = reais(price.MSRP);
      if (final !== null && initial !== null) return make("xbox", `https://www.xbox.com/pt-BR/games/store/-/${bigId}`, final, initial);
    }
  }
  return null;
}

/**
 * A página brasileira da PS Store traz um JSON com os valores em centavos. Ofertas ligadas a
 * assinatura (PS Plus: "qualifications" preenchido ou isTiedToSubscription) são puladas.
 */
export function parsePlayStation(html: string, conceptId: string): StorePrice | null {
  const re = /"basePriceValue":(\d+),"discountedValue":(\d+),"currencyCode":"BRL"/g;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    // Os campos desta oferta: o texto até a próxima oferta (no máximo 600 caracteres).
    const rest = html.slice(m.index + m[0].length, m.index + m[0].length + 600);
    const next = rest.indexOf('"basePriceValue"');
    const own = next === -1 ? rest : rest.slice(0, next);
    const subscription = !own.startsWith(',"qualifications":[]') && own.startsWith(',"qualifications":');
    if (subscription || own.includes('"isTiedToSubscription":true')) continue;
    const free = own.includes('"isFree":true');
    return make("playstation", `https://store.playstation.com/pt-br/concept/${conceptId}`, Number(m[2]), Number(m[1]), free);
  }
  return null;
}

/** O nsuid das Américas (vale para o Brasil) começa com 7001. */
export function parseNintendoNsuid(html: string): string | null {
  return html.match(/"nsuid":"(7001\d{10})"/)?.[1] ?? null;
}

export function parseNintendoPrice(json: unknown, url: string): StorePrice | null {
  const p = obj(arr(obj(json)?.prices)[0]);
  const regular = obj(p?.regular_price);
  if (p?.sales_status !== "onsale" || regular?.currency !== "BRL") return null;
  const initial = reais(regular.raw_value);
  const discount = obj(p.discount_price);
  const final = discount?.currency === "BRL" ? reais(discount.raw_value) : initial;
  return initial === null || final === null ? null : make("nintendo", url, final, initial);
}

export function parseAppStore(json: unknown): StorePrice | null {
  const r = obj(arr(obj(json)?.results)[0]);
  const cents = reais(r?.price);
  if (!r || r.currency !== "BRL" || cents === null || typeof r.trackViewUrl !== "string") return null;
  let url: string;
  try {
    const u = new URL(r.trackViewUrl);
    if (u.protocol !== "https:") return null;
    u.search = "";
    url = u.href;
  } catch {
    return null;
  }
  return make("app-store", url, cents, cents);
}
