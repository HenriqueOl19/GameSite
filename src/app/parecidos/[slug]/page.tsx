import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RatingBadge } from "@/components/GameCard";
import { MenorPreco } from "@/components/parecidos/MenorPreco";
import { getJogo } from "@/lib/catalog/catalog";
import { jsonLdScript } from "@/lib/catalog/jsonld";
import { joinPt, sharedGenres, similarIntro } from "@/lib/catalog/parecidos";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86400;

// Nenhuma página no build; cada uma é gerada na 1ª visita e fica em cache.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const slug = (await params).slug;
    const game = await getJogo(slug);
    if (!game) return { title: "Jogo não encontrado — SavePoint" };
    const n = game.similar.length;
    const title = `Jogos parecidos com ${game.name}${n > 0 ? `: ${n} ${n === 1 ? "sugestão" : "sugestões"}` : ""} — SavePoint`;
    const description = similarIntro(game, n);
    return {
      title,
      description,
      alternates: { canonical: `/parecidos/${slug}` },
      openGraph: { title, description, type: "website", locale: "pt_BR", siteName: "SavePoint" },
      ...(n === 0 ? { robots: { index: false, follow: true } } : {}),
    };
  } catch {
    return { title: "SavePoint" };
  }
}

/** "Jogos parecidos com X": os parecidos do IGDB, com o que têm em comum, nota e o preço de hoje. */
export default async function ParecidosPage({ params }: Props) {
  const game = await getJogo((await params).slug);
  if (!game) notFound();
  const similar = game.similar;
  const heading = `Jogos parecidos com ${game.name}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: heading,
    numberOfItems: similar.length,
    itemListElement: similar.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.name, url: `${SITE_URL}/jogo/${g.slug}` })),
  };

  return (
    <article className="max-w-4xl pt-8">
      {similar.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />}
      <Link href={`/jogo/${game.slug}`} className="text-sm font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
        <span aria-hidden="true">← </span>
        <span>Voltar para {game.name}</span>
      </Link>
      <h1 className="mt-3 font-menu text-3xl font-semibold text-white sm:text-4xl">{heading}</h1>
      {similar.length === 0 ? (
        <p className="mt-4 text-zinc-300">
          {game.name} ainda não tem jogos parecidos na nossa base.{" "}
          <Link href="/match" className="font-semibold text-cyan-300 hover:text-cyan-200">
            Experimente o Match de jogos
          </Link>
          .
        </p>
      ) : (
        <>
          <p className="mt-4 max-w-2xl text-lg text-zinc-300">{similarIntro(game, similar.length)}</p>
          <ol aria-label={heading} className="mt-8 space-y-4">
            {similar.map((g, i) => {
              const common = sharedGenres(game.genres, g.genres);
              return (
                <li key={g.slug} className="panel flex gap-4 p-4">
                  <span aria-hidden="true" className="text-brand-gradient w-8 shrink-0 font-display text-3xl font-extrabold leading-none">
                    {i + 1}
                  </span>
                  <Link href={`/jogo/${g.slug}`} tabIndex={-1} aria-hidden="true" className="pixel-corners relative aspect-[3/4] w-20 shrink-0 overflow-hidden bg-zinc-800 sm:w-24">
                    {g.coverUrl && <Image src={g.coverUrl} alt="" fill sizes="96px" className="object-cover" />}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-display text-lg font-bold text-white">
                        <Link href={`/jogo/${g.slug}`} className="hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
                          {g.name}
                        </Link>
                      </h2>
                      <RatingBadge rating={g.rating} className="shrink-0" />
                    </div>
                    <p className="text-sm text-zinc-400">{[g.year, joinPt(g.genres.slice(0, 3))].filter(Boolean).join(" · ")}</p>
                    {common.length > 0 && <p className="mt-1 text-sm text-zinc-200">Em comum: {joinPt(common)}</p>}
                    <div className="mt-2">
                      <MenorPreco slug={g.slug} />
                    </div>
                    <Link href={`/parecidos/${g.slug}`} className="mt-2 inline-block text-sm font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
                      Parecidos com {g.name}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </article>
  );
}
