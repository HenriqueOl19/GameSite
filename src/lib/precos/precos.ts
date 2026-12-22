import "server-only";
import { parseAppStore, parseGog, parseNintendoNsuid, parseNintendoPrice, parsePlayStation, parseSteam, parseXbox } from "./fontes";
import type { PriceStore, StoreIds, StorePrice } from "./types";

export { cheapest, formatBRL } from "./formato";

export const PRICE_REVALIDATE = 21600; // 6 horas

const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; GameSite/1.0)", "Accept-Language": "pt-BR,pt;q=0.9" };

async function get(url: string, as: "json" | "text"): Promise<unknown> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(5000), next: { revalidate: PRICE_REVALIDATE } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return as === "json" ? res.json() : res.text();
}

/** A página brasileira da Nintendo tem o mesmo caminho da americana, com /pt-br/. */
function nintendoBrUrl(url: string): string {
  const u = new URL(url);
  u.pathname = u.pathname.replace(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?store\//i, "/pt-br/store/");
  return u.href;
}

const ORDER: PriceStore[] = ["steam", "gog", "playstation", "xbox", "nintendo", "app-store"];

/** Preços das lojas brasileiras, em paralelo. Uma loja que falha (ou muda o formato) só fica de fora. */
export async function getPrecos(ids: StoreIds): Promise<StorePrice[]> {
  const jobs: Promise<StorePrice | null>[] = [];
  if (ids.steam !== null)
    jobs.push(get(`https://store.steampowered.com/api/appdetails?appids=${ids.steam}&cc=br&l=portuguese&filters=price_overview`, "json").then((j) => parseSteam(j, ids.steam!)));
  if (ids.gog && ids.gogUrl) jobs.push(get(`https://api.gog.com/products/${ids.gog}/prices?countryCode=BR`, "json").then((j) => parseGog(j, ids.gogUrl!)));
  if (ids.playstation)
    jobs.push(get(`https://store.playstation.com/pt-br/concept/${ids.playstation}`, "text").then((h) => parsePlayStation(String(h), ids.playstation!)));
  if (ids.xbox)
    jobs.push(get(`https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=${ids.xbox}&market=BR&languages=pt-BR`, "json").then((j) => parseXbox(j, ids.xbox!)));
  if (ids.nintendoUrl) {
    const url = nintendoBrUrl(ids.nintendoUrl);
    jobs.push(
      get(url, "text").then(async (h) => {
        const nsuid = parseNintendoNsuid(String(h));
        if (!nsuid) return null;
        return parseNintendoPrice(await get(`https://api.ec.nintendo.com/v1/price?country=BR&lang=pt&ids=${nsuid}`, "json"), url);
      }),
    );
  }
  if (ids.appStore) jobs.push(get(`https://itunes.apple.com/lookup?id=${ids.appStore}&country=br`, "json").then(parseAppStore));

  const results = await Promise.allSettled(jobs);
  const prices = results.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
  return prices.sort((a, b) => ORDER.indexOf(a.store) - ORDER.indexOf(b.store));
}
