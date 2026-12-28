import type { Metadata } from "next";
import Link from "next/link";
import { GameCard } from "@/components/GameCard";
import { PlatformFilter } from "@/components/PlatformFilter";
import { platformSlug } from "@/lib/catalog/platforms";
import { ALL_PLATFORMS_PARAM, resolvePlatforms } from "@/lib/plataformas/consoles";
import { getMyConsoles } from "@/lib/plataformas/consolesServidor";
import { formatBRL } from "@/lib/precos/formato";
import { getPromocoes } from "@/lib/precos/promocoes";
import { DEAL_SORTS, filterDeals, type DealSort } from "@/lib/precos/promocoesFiltro";

export const metadata: Metadata = {
  title: "Promoções da semana — SavePoint",
  description: "Jogos em promoção nas lojas brasileiras: Steam, GOG, PlayStation, Xbox, Nintendo e App Store.",
  alternates: { canonical: "/promocoes" },
};
// A 1ª montagem da lista confere muitas lojas; depois fica guardada por 6 h.
export const maxDuration = 60;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const SORT_LABEL: Record<DealSort, string> = { desconto: "Maior desconto", preco: "Menor preço" };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function PromocoesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const mine = await getMyConsoles();
  const { families, active } = resolvePlatforms(sp.plataforma, mine);
  const ordem = first(sp.ordem);
  const sort: DealSort = (DEAL_SORTS as string[]).includes(ordem ?? "") ? (ordem as DealSort) : "desconto";
  const all = await getPromocoes();
  const deals = filterDeals(all, families, sort);

  const sortHref = (s: DealSort) => {
    const p = new URLSearchParams();
    if (active === "todas" && mine.length > 0) p.set("plataforma", ALL_PLATFORMS_PARAM);
    else if (active !== "todas" && active !== "meus") p.set("plataforma", platformSlug(active));
    if (s !== "desconto") p.set("ordem", s);
    const q = p.toString();
    return q ? `/promocoes?${q}` : "/promocoes";
  };

  return (
    <div className="pt-8">
      <header className="relative">
        <h1 className="font-menu text-4xl font-semibold text-white">Promoções da semana</h1>
        <p className="mt-2 max-w-2xl text-zinc-400">
          Jogos populares com desconto nas lojas brasileiras. Preços atualizados a cada 6 horas; podem mudar.
        </p>
      </header>
      <PlatformFilter basePath="/promocoes" active={active} mine={mine} extraQuery={sort !== "desconto" ? `ordem=${sort}` : ""} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-400">
          {deals.length === 1 ? "1 jogo em promoção" : `${deals.length} jogos em promoção`}
        </p>
        <nav aria-label="Ordem" className="flex gap-1 rounded-full border border-white/10 bg-white/5 p-1">
          {DEAL_SORTS.map((s) => (
            <Link
              key={s}
              href={sortHref(s)}
              aria-current={s === sort ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 ${
                s === sort ? "bg-white/15 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              {SORT_LABEL[s]}
            </Link>
          ))}
        </nav>
      </div>
      {deals.length === 0 ? (
        <p className="mt-8 rounded-sm border border-dashed border-white/15 bg-white/[0.03] p-8 text-center text-zinc-300">
          {all.length === 0 ? "Nenhuma promoção encontrada agora. Volte mais tarde." : "Nenhuma promoção para essa plataforma agora."}
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {deals.map(({ game, best, prices }) => (
            <li key={game.id}>
              <GameCard game={game} />
              <div data-deal className="mt-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
                <p className="flex flex-wrap items-center gap-x-2">
                  <span className="rounded-md bg-emerald-500 px-1.5 py-0.5 text-xs font-black text-zinc-950">-{best.discountPercent}%</span>
                  <span className="font-display text-lg font-bold text-white">{formatBRL(best.final)}</span>
                  <s className="text-xs text-zinc-500">
                    <span className="sr-only">antes </span>
                    {formatBRL(best.initial)}
                  </s>
                </p>
                <p className="text-xs text-zinc-400">
                  na {best.label}
                  {prices.length > 1 && <span className="text-zinc-500"> · +{prices.length - 1} {prices.length === 2 ? "loja" : "lojas"}</span>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
