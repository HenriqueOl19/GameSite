import type { OfficialLink, StoreId, StoreLink } from "@/lib/catalog/types";
import { ExternalLink } from "./ExternalStoreLink";
import type { PriceStore } from "@/lib/precos/types";
import { ExtraPriceStores, PriceNote, PricesProvider, PriceTag, SubscriptionBadges } from "./StorePrices";

const PRICED: StoreId[] = ["steam", "gog", "playstation", "xbox", "nintendo", "app-store"];

/**
 * "Onde comprar": as lojas onde o jogo está à venda e, à parte, o site oficial e o Discord.
 * Com `slug`, os preços em reais chegam do navegador (rota /api/precos) e aparecem abaixo de cada loja.
 */
export function StoreLinks({ stores, officialLinks, slug }: { stores: StoreLink[]; officialLinks: OfficialLink[]; slug?: string }) {
  if (stores.length === 0 && officialLinks.length === 0) return null;
  const content = (
    <section aria-labelledby="onde-comprar" className="mt-10">
      <h2 id="onde-comprar" className="font-menu text-xl font-semibold text-white">
        Onde comprar
      </h2>
      {stores.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {stores.map((s) => (
            <li key={s.store}>
              <ExternalLink icon={s.store} label={s.label} url={s.url} />
              {PRICED.includes(s.store) && <PriceTag store={s.store as PriceStore} />}
            </li>
          ))}
          <ExtraPriceStores known={stores.map((s) => s.store)} />
        </ul>
      )}
      <PriceNote />
      <SubscriptionBadges />
      {officialLinks.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Links oficiais">
          {officialLinks.map((l) => (
            <li key={l.kind}>
              <ExternalLink icon={l.kind} label={l.label} url={l.url} subtle />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
  return slug ? <PricesProvider slug={slug}>{content}</PricesProvider> : content;
}
