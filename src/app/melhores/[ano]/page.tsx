import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GameCard } from "@/components/GameCard";
import { BEST_OF_YEAR_SIZE, bestYears, currentYear, parseBestYear } from "@/lib/catalog/anos";
import { getMelhoresDoAno } from "@/lib/catalog/catalog";
import { jsonLdScript } from "@/lib/catalog/jsonld";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86400;

type Props = { params: Promise<{ ano: string }> };

// O ano atual e os 4 anteriores saem no build; os outros, na 1ª visita.
export async function generateStaticParams() {
  return bestYears().slice(0, 5).map((y) => ({ ano: String(y) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const year = parseBestYear((await params).ano);
  if (year === null) return { title: "Ano não encontrado — SavePoint" };
  const games = await getMelhoresDoAno(year, BEST_OF_YEAR_SIZE).catch(() => null);
  return {
    title: `Melhores jogos de ${year}: os mais bem avaliados do ano — SavePoint`,
    description: `O ranking dos jogos lançados em ${year} com as melhores notas da crítica e dos jogadores${games?.[0] ? `, com ${games[0].name} em 1º lugar` : ""}.`,
    alternates: { canonical: `/melhores/${year}` },
    ...(games && games.length === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

const navLink =
  "pixel-corners border border-white/15 bg-white/5 px-3 py-1.5 font-display text-sm font-bold tabular-nums text-white hover:border-white/30 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300";

export default async function MelhoresDoAnoPage({ params }: Props) {
  const year = parseBestYear((await params).ano);
  if (year === null) notFound();
  // Se o IGDB falhar, o erro sobe: o cache continua servindo a última versão boa, ou aparece a página de erro.
  const games = await getMelhoresDoAno(year, BEST_OF_YEAR_SIZE);
  const ongoing = year === currentYear();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Melhores jogos de ${year}`,
    numberOfItems: games.length,
    itemListElement: games.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.name, url: `${SITE_URL}/jogo/${g.slug}` })),
  };

  return (
    <div className="pt-8">
      {games.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />}
      <h1 className="font-menu text-4xl font-semibold text-white">
        {/* O ano na fonte de texto: a pixel confunde 5, 6 e 8. */}
        Melhores jogos de <span className="font-display font-extrabold tabular-nums">{year}</span>
      </h1>
      <p className="mt-2 max-w-2xl text-zinc-400">
        {ongoing
          ? `Os jogos lançados em ${year} com as melhores notas até agora, somando crítica e jogadores.`
          : `Os jogos lançados em ${year} com as melhores notas da crítica e dos jogadores.`}{" "}
        Só entram jogos com 50 avaliações ou mais, para a nota valer.
      </p>
      <nav aria-label="Outros anos" className="mt-4 flex flex-wrap gap-2">
        {year > bestYears().at(-1)! && (
          <Link href={`/melhores/${year - 1}`} aria-label={`Melhores de ${year - 1}`} className={navLink}>
            <span aria-hidden="true">← </span>{year - 1}
          </Link>
        )}
        {!ongoing && (
          <Link href={`/melhores/${year + 1}`} aria-label={`Melhores de ${year + 1}`} className={navLink}>
            {year + 1}<span aria-hidden="true"> →</span>
          </Link>
        )}
        <Link href="/melhores" className={navLink}>
          Todos os anos
        </Link>
      </nav>

      {games.length === 0 ? (
        <p className="mt-8 text-zinc-400">Ainda não há jogos de {year} com avaliações suficientes.</p>
      ) : (
        <ol className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {games.map((game, i) => (
            <li key={game.id}>
              <GameCard game={game} rank={i + 1} eager={i < 2} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
