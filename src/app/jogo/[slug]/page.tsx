import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { RatingBadge } from "@/components/GameCard";
import { FichaCards } from "@/components/FichaCards";
import { Gallery } from "@/components/Gallery";
import { GameSummaryText, SummarySkeleton } from "@/components/GameSummaryText";
import { PlatformStrip } from "@/components/PlatformStrip";
import { GameRow } from "@/components/GameRow";
import { getJogo } from "@/lib/catalog/catalog";

export const revalidate = 86400;

// Nenhuma página gerada no build; cada jogo é gerado na 1ª visita e fica em cache (ISR).
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const game = await getJogo((await params).slug);
    return { title: game ? `${game.name} — GameSite` : "Jogo não encontrado — GameSite" };
  } catch {
    return { title: "GameSite" };
  }
}

export default async function GamePage({ params }: Props) {
  const game = await getJogo((await params).slug);
  if (!game) notFound();

  const hasMedia = game.videoId !== null || game.screenshots.length > 0;
  const facts = [game.year, game.developer].filter(Boolean).join(" · ");

  return (
    <article className="relative">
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
          <div className="h-full w-full bg-gradient-to-br from-violet-700/40 to-cyan-800/30 blur-3xl" />
        )}
      </div>

      <div className="glass mt-6 flex flex-col gap-6 rounded-2xl p-5 sm:flex-row sm:p-8">
        <div className="relative aspect-[3/4] w-40 shrink-0 overflow-hidden rounded-xl bg-zinc-800 shadow-2xl ring-1 ring-white/15 sm:w-52">
          {game.coverUrl ? (
            <Image src={game.coverUrl} alt={`Capa de ${game.name}`} fill sizes="208px" className="object-cover" priority />
          ) : (
            <div className="flex h-full items-end p-3 text-sm text-zinc-300">{game.name}</div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl">{game.name}</h1>
            <RatingBadge rating={game.rating} className="px-2.5 py-1 text-base" />
          </div>
          {facts && <p className="mt-2 text-zinc-400">{facts}</p>}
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
          <PlatformStrip platforms={game.platforms} otherPlatforms={game.otherPlatforms} />
          {game.summary && (
            <Suspense fallback={<SummarySkeleton />}>
              <GameSummaryText text={game.summary} />
            </Suspense>
          )}
        </div>
      </div>

      <FichaCards
        portuguese={game.portuguese}
        classInd={game.classInd}
        timeToBeat={game.timeToBeat}
        gameModes={game.gameModes}
      />

      {hasMedia && (
        <section className="mt-12">
          <h2 className="mb-4 flex items-center gap-3 font-display text-lg font-bold text-white sm:text-xl">
            <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
            Imagens e trailer
          </h2>
          {game.videoId && (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${game.videoId}`}
              title={`Trailer de ${game.name}`}
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="mb-4 aspect-video w-full rounded-xl ring-1 ring-white/10"
            />
          )}
          <Gallery images={game.screenshots.slice(0, 6)} title={game.name} />
        </section>
      )}

      <GameRow title="Se você curtiu este, experimente" games={game.similar} />
    </article>
  );
}
