import "server-only";
import { unstable_cache } from "next/cache";
import { parseAppStore, parseGog, parseNintendoNsuid, parseNintendoPrice, parsePlayStation, parseSteam, parseXbox } from "./fontes";
import type { PriceStore, StoreIds, StorePrice } from "./types";

export { cheapest, formatBRL } from "./formato";

export const PRICE_REVALIDATE = 21600; // 6 horas

const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; GameSite/1.0)", "Accept-Language": "pt-BR,pt;q=0.9" };

export async function get(url: string, as: "json" | "text"): Promise<unknown> {
  // Sem cache no fetch: só o preço já lido e válido vai para o cache (ver `cachedPrice`).
  // Uma segunda tentativa cobre conexões paradas no servidor (o 1º pedido às vezes trava).
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(4000), cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await (as === "json" ? res.json() : res.text());
    } catch (err) {
      const retriable = !(err instanceof Error && err.message.startsWith("HTTP "));
      if (attempt >= 1 || !retriable) throw err;
    }
  }
}

/** Leva o link da Nintendo (americano, antigo ou novo) para a loja brasileira. */
export function nintendoBrUrl(url: string): string {
  const u = new URL(url);
  const slug = u.pathname.match(/\/(?:store\/products|games\/detail)\/([^/]+)/)?.[1];
  if (slug) u.pathname = `/pt-br/store/products/${slug}/`;
  return u.href;
}

const ORDER: PriceStore[] = ["steam", "gog", "playstation", "xbox", "nintendo", "app-store"];

/**
 * Guarda por 6 horas só um preço válido: uma resposta sem preço (ex.: a Steam limitando pedidos)
 * lança erro e não é guardada, então a próxima visita tenta de novo.
 */
function cachedPrice(key: string, load: () => Promise<StorePrice | null>): Promise<StorePrice | null> {
  return unstable_cache(
    async () => {
      const price = await load();
      if (!price) throw new Error("sem preço");
      return price;
    },
    ["preco-v2", key],
    { revalidate: PRICE_REVALIDATE },
  )().catch(() => null);
}

/** Preços das lojas brasileiras, em paralelo. Uma loja que falha (ou muda o formato) só fica de fora. */
export async function getPrecos(ids: StoreIds): Promise<StorePrice[]> {
  const { steam, gog, gogUrl, playstation, xbox, nintendoUrl, appStore } = ids;
  const jobs: Promise<StorePrice | null>[] = [];
  if (steam !== null)
    jobs.push(
      cachedPrice(`steam:${steam}`, async () =>
        parseSteam(await get(`https://store.steampowered.com/api/appdetails?appids=${steam}&cc=br&l=portuguese&filters=basic,price_overview`, "json"), steam),
      ),
    );
  if (gog && gogUrl)
    jobs.push(cachedPrice(`gog:${gog}`, async () => parseGog(await get(`https://api.gog.com/products/${gog}/prices?countryCode=BR`, "json"), gogUrl)));
  if (playstation)
    jobs.push(
      cachedPrice(`ps:${playstation}`, async () =>
        parsePlayStation(String(await get(`https://store.playstation.com/pt-br/concept/${playstation}`, "text")), playstation),
      ),
    );
  if (xbox)
    jobs.push(
      cachedPrice(`xbox:${xbox}`, async () =>
        parseXbox(await get(`https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=${xbox}&market=BR&languages=pt-BR`, "json"), xbox),
      ),
    );
  if (nintendoUrl) {
    const url = nintendoBrUrl(nintendoUrl);
    jobs.push(
      cachedPrice(`nintendo:${url}`, async () => {
        const nsuid = parseNintendoNsuid(String(await get(url, "text")));
        if (!nsuid) return null;
        return parseNintendoPrice(await get(`https://api.ec.nintendo.com/v1/price?country=BR&lang=pt&ids=${nsuid}`, "json"), url);
      }),
    );
  }
  if (appStore)
    jobs.push(cachedPrice(`app:${appStore}`, async () => parseAppStore(await get(`https://itunes.apple.com/lookup?id=${appStore}&country=br`, "json"))));

  const prices = (await Promise.all(jobs)).filter((p): p is StorePrice => p !== null);
  return prices.sort((a, b) => ORDER.indexOf(a.store) - ORDER.indexOf(b.store));
}
