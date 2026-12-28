import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GameGrid } from "@/components/GameGrid";
import { SortTabs } from "@/components/SortTabs";
import { StyleFilters } from "@/components/StyleFilters";
import { getJogosDoEstilo, type StylePage, type StyleSort } from "@/lib/catalog/catalog";
import { filtersToParams, parseFilters } from "@/lib/catalog/filtros";
import { activeChips, styleHref } from "@/lib/catalog/filtrosEstilo";
import { getStyle } from "@/lib/catalog/styles";
import { getMyConsoles } from "@/lib/plataformas/consolesServidor";


type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const SORTS: StyleSort[] = ["em-alta", "melhores", "lancamentos"];
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function parseSort(v: string | undefined): StyleSort {
  return SORTS.includes(v as StyleSort) ? (v as StyleSort) : "em-alta";
}

function parsePage(v: string | undefined): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const style = getStyle((await params).slug);
  if (!style) return { title: "Estilo não encontrado — SavePoint" };
  return {
    title: `Melhores jogos de ${style.name} — SavePoint`,
    description: `Os jogos de ${style.name} mais bem avaliados e em alta, com filtros por plataforma, nota, ano, preço e duração.`,
    alternates: { canonical: `/estilo/${style.slug}` },
  };
}

export default async function StylePageRoute({ params, searchParams }: Props) {
  const style = getStyle((await params).slug);
  if (!style) notFound();

  const query = await searchParams;
  const sort = parseSort(first(query.ordem));
  const page = parsePage(first(query.pagina));
  const basePath = `/estilo/${style.slug}`;
  const now = new Date();
  // Os mesmos filtros da busca; "ordem" e "pagina" são da página do estilo, e o estilo é o da página.
  const filters = {
    ...parseFilters({ ...query, ordem: undefined, pagina: undefined }, now),
    q: "",
    style: null,
    mine: await getMyConsoles(),
  };
  const filterQuery = filtersToParams({ ...filters, sort: "populares" });
  const filtered = activeChips(basePath, sort, filters).length > 0;

  let result: StylePage | null = null;
  try {
    result = await getJogosDoEstilo(style, sort, page, now, filters);
  } catch {
    result = null;
  }

  return (
    <div className="pt-8">
      <h1 className="font-menu text-4xl font-semibold text-white">{style.name}</h1>
      {style.description && (
        <p data-testid="style-description" className="mt-2 max-w-2xl text-zinc-400">
          {style.description}
        </p>
      )}
      <SortTabs basePath={basePath} active={sort} query={filterQuery} />
      <StyleFilters styleName={style.name} basePath={basePath} sort={sort} filters={filters} now={now} />

      <div className="mt-6">
        {result === null ? (
          <p className="rounded-md bg-zinc-900 p-4 text-zinc-300">Não foi possível carregar os jogos agora.</p>
        ) : result.games.length === 0 && filtered ? (
          <div className="panel p-6">
            <p className="font-semibold text-white">Nenhum jogo de {style.name} combina com esses filtros.</p>
            {sort === "em-alta" && (
              <p className="mt-1 text-sm text-zinc-400">
                “Em alta agora” só olha os lançamentos recentes. Experimente “Mais bem avaliados” ou “Lançamentos”, que olham todos os anos.
              </p>
            )}
            <Link href={`${basePath}?ordem=${sort}${filters.mine.length > 0 ? "&plataforma=todas" : ""}`} className="mt-3 inline-block text-sm font-semibold text-cyan-300 hover:text-cyan-200">
              Limpar filtros
            </Link>
          </div>
        ) : result.games.length === 0 ? (
          <p className="text-zinc-400">Nenhum jogo encontrado neste estilo.</p>
        ) : (
          <GameGrid games={result.games} />
        )}
      </div>

      {result?.hasMore && (
        <div className="mt-8 text-center">
          <Link
            href={styleHref(basePath, sort, filters, page + 1)}
            className="inline-block rounded-md bg-zinc-800 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-700"
          >
            Carregar mais
          </Link>
        </div>
      )}
    </div>
  );
}
