import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GameRow } from "@/components/GameRow";
import { getAcabaramDeSair, getEmAlta, getEmBreve, getMelhoresDaPlataforma } from "@/lib/catalog/catalog";
import { releasePhrase } from "@/lib/catalog/detalhes";
import { jsonLdScript } from "@/lib/catalog/jsonld";
import type { GameSummary } from "@/lib/catalog/types";
import { getPlatformPage, PLATFORM_PAGES } from "@/lib/plataformas/paginas";
import { SITE_URL } from "@/lib/site";

export const revalidate = 21600;
const ROW = 12;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return PLATFORM_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getPlatformPage((await params).slug);
  if (!page) return { title: "Plataforma não encontrada — SavePoint" };
  return {
    title: `Jogos de ${page.name}: em alta, mais bem avaliados e lançamentos — SavePoint`,
    description: page.intro,
    alternates: { canonical: `/plataforma/${page.slug}` },
  };
}

const value = <T,>(r: PromiseSettledResult<T>): T | null => (r.status === "fulfilled" ? r.value : null);

function More({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="-mt-2 mb-3 block w-fit text-sm font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
      {children}
    </Link>
  );
}

export default async function PlatformPageRoute({ params }: Props) {
  const page = getPlatformPage((await params).slug);
  if (!page) notFound();
  const { family, slug, name, where } = page;
  const now = new Date();
  const q = `?plataforma=${slug}`;

  const [trending, best, recent, upcoming] = await Promise.allSettled([
    getEmAlta(ROW, now, [family]),
    getMelhoresDaPlataforma(family, ROW, now),
    getAcabaramDeSair(ROW, now, [family]),
    getEmBreve(ROW, now, [family]),
  ]);
  const bestGames: GameSummary[] = value(best) ?? [];
  const upcomingList = value(upcoming) ?? [];
  const upcomingGames: GameSummary[] = upcomingList;
  const upcomingCaptions = upcomingList.map((u) => releasePhrase(u.release, now).text.replace(/^(Lança em|Previsto para o|Previsto para) /, ""));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Jogos de ${name} mais bem avaliados`,
    numberOfItems: bestGames.length,
    itemListElement: bestGames.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.name, url: `${SITE_URL}/jogo/${g.slug}` })),
  };

  return (
    <div className="pt-8">
      {bestGames.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />}
      <header>
        <h1 className="font-menu text-4xl font-semibold text-white">Jogos de {name}</h1>
        <p className="mt-2 max-w-2xl text-zinc-400">{page.intro}</p>
        <Link
          href={`/promocoes${q}`}
          className="mt-4 inline-flex items-center pixel-corners border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:border-white/30 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          Ver promoções {where}
        </Link>
      </header>
      <GameRow title={`Em alta ${where}`} games={value(trending) ?? []} ranked notice={<More href={`/em-alta${q}`}>{`Ver tudo em alta ${where}`}</More>} />
      <GameRow title="Os mais bem avaliados" games={bestGames} notice={<p className="-mt-2 mb-3 text-sm text-zinc-400">Notas de crítica e jogadores, só de jogos com muitas avaliações.</p>} />
      <GameRow title="Acabaram de sair" games={value(recent) ?? []} notice={<More href={`/lancamentos${q}`}>{`Ver todos os lançamentos ${where}`}</More>} />
      <GameRow title="Em breve" games={upcomingGames} captions={upcomingCaptions} notice={<More href={`/lancamentos/calendario${q}`}>Ver calendário de lançamentos</More>} />
    </div>
  );
}
