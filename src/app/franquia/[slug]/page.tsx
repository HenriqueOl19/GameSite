import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GameCard } from "@/components/GameCard";
import { getFranquia, type Franquia } from "@/lib/catalog/catalog";
import { jsonLdScript } from "@/lib/catalog/jsonld";
import type { GameSummary } from "@/lib/catalog/types";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86400;

// Nenhuma página no build; cada uma é gerada na 1ª visita e fica em cache.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

/** Sem nenhum jogo "principal" (série pequena ou pouco avaliada), todos viram principais. */
function split(f: Franquia): { main: GameSummary[]; others: GameSummary[] } {
  return f.main.length > 0 ? { main: f.main, others: f.others } : { main: f.others, others: [] };
}

function summary(main: GameSummary[]): string {
  const n = main.length;
  const years = main.map((g) => g.year).filter((y): y is number => y !== null);
  const range = years.length > 1 && Math.min(...years) !== Math.max(...years) ? `, de ${Math.min(...years)} a ${Math.max(...years)}` : "";
  const rated = main.filter((g) => g.rating !== null);
  const best = rated.length > 0 ? rated.reduce((a, b) => ((b.rating ?? 0) > (a.rating ?? 0) ? b : a)) : null;
  return `${n} ${n === 1 ? "jogo principal" : "jogos principais"}${range}.${best ? ` O mais bem avaliado é ${best.name} (nota ${best.rating}).` : ""}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const f = await getFranquia(slug).catch(() => null);
  if (!f) return { title: "Franquia não encontrada — SavePoint" };
  return {
    title: `Ordem dos jogos de ${f.name}: todos em ordem de lançamento — SavePoint`,
    description: `Todos os jogos de ${f.name} em ordem de lançamento. ${summary(split(f).main)}`,
    alternates: { canonical: `/franquia/${slug}` },
  };
}

export default async function FranquiaPage({ params }: Props) {
  const slug = (await params).slug;
  // Se o IGDB falhar, o erro sobe: o cache continua servindo a última versão boa, ou aparece a página de erro.
  const f = await getFranquia(slug);
  if (!f) notFound();
  const { main, others } = split(f);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Jogos de ${f.name} em ordem de lançamento`,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    numberOfItems: main.length,
    itemListElement: main.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.name, url: `${SITE_URL}/jogo/${g.slug}` })),
  };

  return (
    <div className="pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
      <Link href="/franquias" className="text-sm font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
        <span aria-hidden="true">← </span>
        <span>Todas as franquias</span>
      </Link>
      <h1 className="mt-3 font-menu text-4xl font-semibold text-white">Jogos de {f.name} em ordem de lançamento</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">{summary(main)}</p>

      <ol aria-label="Jogos principais em ordem de lançamento" className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        {main.map((g, i) => (
          <li key={g.id}>
            <p aria-hidden="true" className="mb-1.5 font-display text-lg font-extrabold tabular-nums text-cyan-300">{i + 1}º</p>
            <GameCard game={g} subtitle={g.year !== null ? String(g.year) : "Data a definir"} />
          </li>
        ))}
      </ol>

      {others.length > 0 && (
        <details className="mt-12 panel p-5">
          <summary className="cursor-pointer font-menu font-semibold text-zinc-100 hover:text-white">Outros jogos da série ({others.length})</summary>
          <p className="mt-2 text-sm text-zinc-400">Relançamentos, edições regionais, jogos pequenos e participações, com poucas avaliações.</p>
          <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            {others.map((g) => (
              <li key={g.id} className="flex items-baseline justify-between gap-3 border-b border-white/5 py-1">
                <Link href={`/jogo/${g.slug}`} className="truncate text-zinc-200 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300">
                  {g.name}
                </Link>
                <span className="shrink-0 text-xs tabular-nums text-zinc-500">{g.year ?? "—"}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
