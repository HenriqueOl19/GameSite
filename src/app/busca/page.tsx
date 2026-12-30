import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { AiSearchPanel } from "@/components/AiSearchPanel";
import { GameGrid } from "@/components/GameGrid";
import { SearchFiltersForm } from "@/components/SearchFiltersForm";
import { SurpriseLink } from "@/components/SurpriseLink";
import { explorarJogos } from "@/lib/catalog/catalog";
import { filtersToParams, parseFilters, usesMyConsoles, type SearchFilters, FRIENDS_LABEL } from "@/lib/catalog/filtros";
import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { searchStyles } from "@/lib/catalog/styles";
import { getMyConsoles } from "@/lib/plataformas/consolesServidor";
import { cleanPedido, iaDisponivel, interpretarPedido } from "@/lib/ia/buscaNatural";
import type { GameSummary } from "@/lib/catalog/types";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const { q } = parseFilters(params);
  const base: Metadata = {
    title: q ? `Busca: ${q} — SavePoint` : "Buscar jogos — SavePoint",
    description: "Busque jogos pelo nome ou filtre por plataforma, estilo, ano, nota, duração e preço.",
    alternates: { canonical: "/busca" },
  };
  // Resultados de busca não vão para o Google (o Google pede isso), mas os links deles são seguidos.
  return Object.keys(params).length > 0 ? { ...base, robots: { index: false, follow: true } } : base;
}

const href = (f: SearchFilters, overrides: Partial<SearchFilters> = {}) => {
  const qs = filtersToParams(f, overrides);
  return qs ? `/busca?${qs}` : "/busca";
};

/** Etiquetas dos filtros ativos, cada uma com o link que tira só aquele filtro. */
function activeChips(f: SearchFilters): { label: string; href: string }[] {
  const chips: { label: string; href: string }[] = [];
  if (f.platform) chips.push({ label: PLATFORM_LABEL[f.platform], href: href(f, { platform: null }) });
  else if (usesMyConsoles(f)) chips.push({ label: "Seus consoles", href: href(f, { allPlatforms: true }) });
  if (f.style) chips.push({ label: f.style.name, href: href(f, { style: null }) });
  if (f.from !== null) chips.push({ label: `De ${f.from}`, href: href(f, { from: null }) });
  if (f.to !== null) chips.push({ label: `Até ${f.to}`, href: href(f, { to: null }) });
  if (f.minRating !== null) chips.push({ label: `Nota ${f.minRating}+`, href: href(f, { minRating: null }) });
  if (f.portuguese) chips.push({ label: "Com português", href: href(f, { portuguese: false }) });
  if (f.friends) chips.push({ label: FRIENDS_LABEL[f.friends], href: href(f, { friends: null }) });
  if (f.gamePass) chips.push({ label: "Game Pass", href: href(f, { gamePass: false }) });
  if (f.maxAge) chips.push({ label: f.maxAge === "L" ? "Livre" : `Até ${f.maxAge} anos`, href: href(f, { maxAge: null }) });
  return chips;
}

export default async function SearchPage({ searchParams }: Props) {
  const now = new Date();
  const params = await searchParams;
  // Busca com IA: o pedido vira filtros; se a IA não responder, vira a busca normal pelo texto.
  const pedido = cleanPedido(params.pedido);
  let entendi: string | null = null;
  let aviso: string | null = null;
  let filterParams: Record<string, string | string[] | undefined> = params;
  if (pedido) {
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "anonimo";
    const ia = await interpretarPedido(pedido, ip);
    if (ia.ok) {
      entendi = ia.entendi;
      filterParams = Object.fromEntries(new URLSearchParams(ia.params));
    } else {
      aviso =
        ia.motivo === "limite"
          ? "Muitos pedidos seguidos. Espere um minuto e tente de novo."
          : "A busca com IA não respondeu agora. Mostrando a busca normal pelo texto.";
      filterParams = { q: pedido };
    }
  }
  const f = { ...parseFilters(filterParams, now), mine: await getMyConsoles() };
  const surpriseEmpty = params.surpresa === "vazio";
  const styles = f.q.length >= 2 ? searchStyles(f.q, 10) : [];
  let result: { games: GameSummary[]; hasMore: boolean } | null;
  try {
    result = await explorarJogos(f, now);
  } catch {
    result = null;
  }
  const chips = activeChips(f);

  return (
    <div className="pt-8">
      <h1 className="font-menu text-3xl font-semibold text-white sm:text-4xl">
        {entendi ? "Busca com IA" : f.q ? `Resultados para “${f.q}”` : "Buscar jogos"}
      </h1>
      {iaDisponivel() && <AiSearchPanel pedido={pedido} entendi={entendi} />}
      {aviso && (
        <p role="status" className="mt-3 rounded-md bg-amber-500/10 p-3 text-sm text-amber-200">
          {aviso}
        </p>
      )}
      <SearchFiltersForm filters={f} now={now} />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <SurpriseLink query={filtersToParams(f)} />
        <span className="text-xs text-zinc-500">Sorteia um jogo com os filtros acima.</span>
      </div>
      {surpriseEmpty && (
        <p role="status" className="mt-3 rounded-md bg-amber-500/10 p-3 text-sm text-amber-200">
          Nenhum jogo para sortear com esses filtros.
        </p>
      )}

      {chips.length > 0 && (
        <ul aria-label="Filtros ativos" className="mt-4 flex flex-wrap gap-2">
          {chips.map((c) => (
            <li key={c.label}>
              <Link
                href={c.href}
                aria-label={`Remover filtro: ${c.label}`}
                className="flex items-center gap-1.5 pixel-corners border border-violet-400/50 bg-violet-500/15 px-3 py-1 text-sm font-semibold text-violet-100 hover:bg-violet-500/25 focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                {c.label} <span aria-hidden="true">×</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {styles.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-violet-300">Estilos</h2>
          <ul className="flex flex-wrap gap-2">
            {styles.map((s) => (
              <li key={s.slug}>
                <Link href={`/estilo/${s.slug}`} className="rounded-full bg-zinc-800 px-3 py-1.5 text-sm text-zinc-200 hover:bg-violet-700">
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8" aria-label="Resultados">
        {result === null ? (
          <p className="rounded-md bg-zinc-900 p-4 text-zinc-300">Não foi possível carregar os jogos agora.</p>
        ) : result.games.length === 0 ? (
          <p className="text-zinc-400">Nenhum jogo encontrado com esses filtros.</p>
        ) : (
          <GameGrid games={result.games} />
        )}
      </section>

      {result?.hasMore && (
        <div className="mt-8 text-center">
          <Link
            href={href(f, { page: f.page + 1 })}
            className="inline-block pixel-corners border border-white/15 bg-white/5 px-5 py-2 text-sm font-semibold text-zinc-100 hover:border-violet-400/60 focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            Carregar mais
          </Link>
        </div>
      )}
    </div>
  );
}
