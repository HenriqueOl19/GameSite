import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FichaCards } from "@/components/FichaCards";
import { Gallery } from "@/components/Gallery";
import { GameExtras } from "@/components/GameExtras";
import { ReleaseReminder, SoundtrackLinks } from "@/components/GameListenRemind";
import { GameSummaryText, SummarySkeleton } from "@/components/GameSummaryText";
import { PlatformStrip } from "@/components/PlatformStrip";
import { GameFit } from "@/components/comecar/GameFit";
import { RatingPills } from "@/components/RatingPills";
import { CommunityPill } from "@/components/CommunityPill";
import { CompareButton } from "@/components/CompareButton";
import { RecordView } from "@/components/RecordView";
import { FollowButton } from "@/components/FollowButton";
import { SaveToListButton } from "@/components/SaveToListButton";
import { ShareButton } from "@/components/ShareButton";
import { StoreLinks } from "@/components/StoreLinks";
import { PriceHistory } from "@/components/PriceHistory";
import { VideoTabs } from "@/components/VideoTabs";
import { GameRow } from "@/components/GameRow";
import { GameReviews } from "@/components/GameReviews";
import { ForumPreview } from "@/components/forum/ForumPreview";
import { GameLists } from "@/components/listas/GameLists";
import { getJogo, getJogoBase } from "@/lib/catalog/catalog";
import { releasePhrase } from "@/lib/catalog/detalhes";
import { igdbWebp } from "@/lib/catalog/images";
import { releaseDay } from "@/lib/catalog/lembrete";
import { previewDescription } from "@/lib/catalog/preview";
import { gameJsonLd, jsonLdScript } from "@/lib/catalog/jsonld";
import type { GameSummary } from "@/lib/catalog/types";
import { SITE_URL } from "@/lib/site";
import { traduzirResumo } from "@/lib/translate/deepl";

export const revalidate = 86400;

// Nenhuma página gerada no build; cada jogo é gerado na 1ª visita e fica em cache (ISR).
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

/**
 * Começa a tradução do resumo assim que o básico do jogo chega, em paralelo com o resto das consultas.
 * Quem pedir a mesma tradução depois (título e corpo da página) recebe esta mesma chamada.
 */
function adiantarTraducao(slug: string) {
  void getJogoBase(slug)
    .then((g) => (g?.summary ? traduzirResumo(g.summary) : null))
    .catch(() => null);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const slug = (await params).slug;
    adiantarTraducao(slug);
    const game = await getJogo(slug);
    if (!game) return { title: "Jogo não encontrado — SavePoint" };
    const title = `${game.name}: tempo para zerar, preço e jogos parecidos — SavePoint`;
    // Mesma tradução (e mesmo cache) que a página usa no resumo.
    const summary = game.summary ? (await traduzirResumo(game.summary)).text : null;
    const description = previewDescription(summary, game.name);
    return {
      title,
      description,
      // Sem "images": a prévia vem de ./opengraph-image (uma chave images, mesmo vazia, sobreporia o arquivo).
      openGraph: { title, description, type: "website", locale: "pt_BR", siteName: "SavePoint" },
      twitter: { card: "summary_large_image", title, description },
      alternates: { canonical: `/jogo/${slug}` },
    };
  } catch {
    return { title: "SavePoint" };
  }
}

export default async function GamePage({ params }: Props) {
  const slug = (await params).slug;
  adiantarTraducao(slug);
  const game = await getJogo(slug);
  if (!game) notFound();

  // Só os campos de GameSummary vão para os botões (Client Components), não o jogo inteiro.
  const summary: GameSummary = {
    id: game.id,
    slug: game.slug,
    name: game.name,
    coverUrl: game.coverUrl,
    year: game.year,
    rating: game.rating,
    genres: game.genres,
    platformFamilies: game.platformFamilies,
  };
  const hasMedia = game.videos.length > 0 || game.screenshots.length > 0;
  const now = new Date();
  const release = releasePhrase(game.release, now);
  const reminderDay = releaseDay(game.release, now);
  const released = release.text.startsWith("Lançado");
  const facts = [release.text, game.developer].filter(Boolean).join(" · ");
  // A arte grande do topo; sem ela, uma imagem do jogo.
  const heroArt = game.heroUrl ?? game.screenshots[0] ?? null;
  const techLine = [...game.perspectives, ...game.engines.map((e) => `Motor ${e}`)].join(" · ");

  return (
    <article className="relative">
      {/* Dados estruturados para buscadores (schema.org VideoGame). */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(gameJsonLd(game, SITE_URL)) }} />
      {/* Abertura de matéria: a arte do jogo nítida, de ponta a ponta do conteúdo. */}
      {heroArt && (
        <figure data-hero className="relative mt-6 h-52 overflow-hidden border-2 border-zinc-800 bg-zinc-900 shadow-[4px_4px_0_0_#0d1230] sm:h-80 lg:h-[24rem]">
          {/* A arte é o maior elemento da página: carrega primeiro, no tamanho da tela. */}
          <Image src={igdbWebp(heroArt, "screenshot_big")} alt="" fill sizes="(max-width: 1152px) 100vw, 1152px" preload fetchPriority="high" className="object-cover" />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-transparent to-transparent" />
        </figure>
      )}

      <header className={`relative flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-7 ${heroArt ? "-mt-20 px-4 sm:-mt-28 sm:px-8" : "mt-8"}`}>
        {/* Capa sobre um bloco âmbar deslocado, como no destaque da home. */}
        <div className="relative w-36 shrink-0 self-start sm:w-48">
          <span aria-hidden="true" className="absolute inset-0 translate-x-2.5 translate-y-2.5 bg-cyan-400" />
          <div className="relative aspect-[3/4] overflow-hidden border-2 border-zinc-950 bg-zinc-800">
            {game.coverUrl ? (
              <Image src={igdbWebp(game.coverUrl, "cover_big_2x")} alt={`Capa de ${game.name}`} fill sizes="192px" className="object-cover" preload />
            ) : (
              <div className="flex h-full items-end p-3 text-sm text-zinc-300">{game.name}</div>
            )}
          </div>
        </div>

        <div className="min-w-0 pb-1">
          <h1 className="font-menu text-4xl font-semibold leading-tight text-white sm:text-5xl">{game.name}</h1>
          <RatingPills
            ratings={game.ratings}
            links={{ critics: `/jogo/${game.slug}/critica`, players: `/jogo/${game.slug}/jogadores` }}
            extra={<CommunityPill slug={game.slug} />}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <p className="text-zinc-300">{facts}</p>
            {release.countdown && <span className="bg-brand-gradient px-2.5 py-0.5 text-xs font-bold text-zinc-950">{release.countdown}</span>}
          </div>
        </div>
      </header>

      <div className="mt-8 grid gap-8 border-b-[3px] border-cyan-400 pb-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12">
        <div className="min-w-0">
          {game.summary && (
            <Suspense fallback={<SummarySkeleton />}>
              <GameSummaryText text={game.summary} />
            </Suspense>
          )}
          <RecordView game={summary} />
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <SaveToListButton game={summary} />
            <CompareButton game={summary} variant="pill" />
            <FollowButton game={{ slug: game.slug, name: game.name, coverUrl: game.coverUrl }} />
            <ShareButton title={game.name} />
          </div>
          {reminderDay && <ReleaseReminder game={game} day={reminderDay} site={SITE_URL} />}
        </div>

        <aside aria-label="Ficha rápida" className="min-w-0">
          <GameFit
            slug={game.slug}
            styleSlugs={game.tags.map((t) => t.styleSlug).filter((s): s is string => !!s)}
            platformFamilies={game.platformFamilies}
            similarSlugs={game.similar.map((g) => g.slug)}
          />
          {game.tags.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {game.tags.map((tag) => (
                <li key={tag.name}>
                  {tag.styleSlug ? (
                    <Link
                      href={`/estilo/${tag.styleSlug}`}
                      className="block pixel-corners bg-zinc-800 px-3 py-1 text-xs font-bold text-zinc-100 transition hover:bg-violet-500 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-cyan-400"
                    >
                      {tag.name}
                    </Link>
                  ) : (
                    <span className="block pixel-corners border border-zinc-800 px-3 py-1 text-xs text-zinc-400">{tag.name}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {techLine && (
            <p className="mt-3 flex items-center gap-2 text-sm text-zinc-400">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
              </svg>
              <span>{techLine}</span>
            </p>
          )}
          <PlatformStrip platforms={game.platforms} otherPlatforms={game.otherPlatforms} />
          {released && <SoundtrackLinks name={game.name} />}
        </aside>
      </div>

      <StoreLinks stores={game.stores} officialLinks={game.officialLinks} slug={game.slug} />
      <PriceHistory slug={game.slug} />

      <FichaCards
        portuguese={game.portuguese}
        classInd={game.classInd}
        timeToBeat={game.timeToBeat}
        gameModes={game.gameModes}
        friends={game.friends}
      />

      {hasMedia && (
        <section className="mt-12">
          <h2 className="mb-4 tab">
            Trailers e imagens
          </h2>
          <VideoTabs videos={game.videos} gameName={game.name} />
          <Gallery images={game.screenshots.slice(0, 6)} title={game.name} />
        </section>
      )}

      <GameReviews slug={game.slug} game={summary} />
      <ForumPreview slug={game.slug} />
      <GameLists slug={game.slug} gameName={game.name} />

      <GameExtras extras={game.extras} />
      <GameRow
        title="Da mesma franquia"
        games={game.franchiseGames}
        notice={
          game.seriesPage && (
            <Link href={`/franquia/${game.seriesPage.slug}`} className="-mt-1 mb-4 block w-fit text-sm font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
              Ver todos os jogos de {game.seriesPage.name} em ordem de lançamento
            </Link>
          )
        }
      />
      {game.developer && <GameRow title={`Mais da ${game.developer}`} games={game.studioGames} />}
      <GameRow
        title="Se você curtiu este, experimente"
        games={game.similar}
        notice={
          <Link href={`/parecidos/${game.slug}`} className="-mt-1 mb-4 block w-fit text-sm font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
            Ver todos os jogos parecidos com {game.name}
          </Link>
        }
      />
    </article>
  );
}
