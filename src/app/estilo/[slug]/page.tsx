import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GameGrid } from "@/components/GameGrid";
import { SortTabs } from "@/components/SortTabs";
import { getJogosDoEstilo, type StylePage, type StyleSort } from "@/lib/catalog/catalog";
import { getStyle } from "@/lib/catalog/styles";

export const revalidate = 86400;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ordem?: string | string[]; pagina?: string | string[] }>;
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
  return { title: style ? `${style.name} — GameSite` : "Estilo não encontrado — GameSite" };
}

export default async function StylePageRoute({ params, searchParams }: Props) {
  const style = getStyle((await params).slug);
  if (!style) notFound();

  const query = await searchParams;
  const sort = parseSort(first(query.ordem));
  const page = parsePage(first(query.pagina));
  const basePath = `/estilo/${style.slug}`;

  let result: StylePage | null = null;
  try {
    result = await getJogosDoEstilo(style, sort, page);
  } catch {
    result = null;
  }

  return (
    <div className="pt-8">
      <h1 className="font-display text-4xl font-bold text-white">{style.name}</h1>
      {style.description && (
        <p data-testid="style-description" className="mt-2 max-w-2xl text-zinc-400">
          {style.description}
        </p>
      )}
      <SortTabs basePath={basePath} active={sort} />

      <div className="mt-6">
        {result === null ? (
          <p className="rounded-md bg-zinc-900 p-4 text-zinc-300">Não foi possível carregar os jogos agora.</p>
        ) : result.games.length === 0 ? (
          <p className="text-zinc-400">Nenhum jogo encontrado neste estilo.</p>
        ) : (
          <GameGrid games={result.games} />
        )}
      </div>

      {result?.hasMore && (
        <div className="mt-8 text-center">
          <Link
            href={`${basePath}?ordem=${sort}&pagina=${page + 1}`}
            className="inline-block rounded-md bg-zinc-800 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-700"
          >
            Carregar mais
          </Link>
        </div>
      )}
    </div>
  );
}
