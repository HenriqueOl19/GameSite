import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FichaCards } from "@/components/FichaCards";
import { Gallery } from "@/components/Gallery";
import { GameExtras } from "@/components/GameExtras";
import { GameSummaryText, SummarySkeleton } from "@/components/GameSummaryText";
import { PlatformStrip } from "@/components/PlatformStrip";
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
import { getJogo } from "@/lib/catalog/catalog";
import { releasePhrase } from "@/lib/catalog/detalhes";
import { resizeIgdbUrl } from "@/lib/catalog/images";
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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const game = await getJogo((await params).slug);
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
    };
  } catch {
    return { title: "SavePoint" };
  }
}

export default async function GamePage({ params }: Props) {
  const game = await getJogo((await params).slug);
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
  const release = releasePhrase(game.release, new Date());
  const facts = [release.text, game.developer].filter(Boolean).join(" · ");
  const techLine = [...game.perspectives, ...game.engines.map((e) => `Motor ${e}`)].join(" · ");

  return (
    <article className="relative">
      {/* Dados estruturados para buscadores (schema.org VideoGame). */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(gameJsonLd(game, SITE_URL)) }} />
      {/* Fundo "luz ambiente": a arte do jogo bem desfocada, de ponta a ponta da tela,
          desbotando suave em todas as bordas até o preto (sem bordas visíveis). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -top-32 -z-10 h-[44rem] w-screen -translate-x-1/2 [mask-image:radial-gradient(ellipse_60%_55%_at_50%_35%,black_25%,transparent_100%)]"
      >
        {game.heroUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={game.heroUrl} alt="" className="h-full w-full scale-110 object-cover opacity-45 blur-3xl saturate-150" />
        ) : (
          <div className="h-full w-full bg-zinc-800 blur-3xl" />
        )}
      </div>

      <div className="glass mt-6 flex flex-col gap-6 rounded-2xl p-5 sm:flex-row sm:p-8">
        {/* Capa sobre um bloco âmbar deslocado, como no destaque da home. */}
        <div className="relative w-40 shrink-0 self-start sm:w-52">
          <span aria-hidden="true" className="pixel-corners absolute inset-0 translate-x-2.5 translate-y-2.5 bg-cyan-400/85" />
          <div className="pixel-corners relative aspect-[3/4] overflow-hidden bg-zinc-800">
            {game.coverUrl ? (
              <Image src={resizeIgdbUrl(game.coverUrl, "cover_big_2x")} alt={`Capa de ${game.name}`} fill sizes="208px" className="object-cover" priority />
            ) : (
              <div className="flex h-full items-end p-3 text-sm text-zinc-300">{game.name}</div>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl">{game.name}</h1>
          <RatingPills
            ratings={game.ratings}
            links={{ critics: `/jogo/${game.slug}/critica`, players: `/jogo/${game.slug}/jogadores` }}
            extra={<CommunityPill slug={game.slug} />}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <p className="text-zinc-400">{facts}</p>
            {release.countdown && (
              <span className="bg-brand-gradient rounded-full px-2.5 py-0.5 text-xs font-bold text-zinc-950">
                {release.countdown}
              </span>
            )}
          </div>
          {game.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {game.tags.map((tag) => (
                <li key={tag.name}>
                  {tag.styleSlug ? (
                    <Link
                      href={`/estilo/${tag.styleSlug}`}
                      className="block rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-200 transition hover:border-violet-400/60 hover:bg-violet-500/15 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400"
                    >
                      {tag.name}
                    </Link>
                  ) : (
                    <span className="block rounded-full border border-white/5 px-3 py-1 text-xs text-zinc-400">{tag.name}</span>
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
          {game.summary && (
            <Suspense fallback={<SummarySkeleton />}>
              <GameSummaryText text={game.summary} />
            </Suspense>
          )}
          <RecordView game={summary} />
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <SaveToListButton game={summary} />
            <CompareButton game={summary} variant="pill" />
            <FollowButton game={{ slug: game.slug, name: game.name, coverUrl: game.coverUrl }} />
            <ShareButton title={game.name} />
          </div>
        </div>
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

      <GameReviews slug={game.slug} game={summary} />
      <ForumPreview slug={game.slug} />
      <GameLists slug={game.slug} gameName={game.name} />

      {hasMedia && (
        <section className="mt-12">
          <h2 className="mb-4 flex items-center gap-3 font-pixel text-base text-cyan-300 sm:text-lg">
            <span aria-hidden="true" className="save-gem" />
            Trailers e imagens
          </h2>
          <VideoTabs videos={game.videos} gameName={game.name} />
          <Gallery images={game.screenshots.slice(0, 6)} title={game.name} />
        </section>
      )}

      <GameExtras extras={game.extras} />
      <GameRow title="Da mesma franquia" games={game.franchiseGames} />
      {game.developer && <GameRow title={`Mais da ${game.developer}`} games={game.studioGames} />}
      <GameRow title="Se você curtiu este, experimente" games={game.similar} />
    </article>
  );
}
