import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RatingComparison } from "@/components/RatingComparison";
import { ScoreGauge } from "@/components/ScoreGauge";
import { SteamReviews, SteamReviewsSkeleton } from "@/components/SteamReviews";
import { getJogo } from "@/lib/catalog/catalog";
import { resizeIgdbUrl } from "@/lib/catalog/images";
import { comparisonRows, ratingGap, reviewLinks } from "@/lib/catalog/notas";
import { steamAppId } from "@/lib/steam/reviews";

export const revalidate = 86400;

export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const game = await getJogo((await params).slug);
    return { title: game ? `Notas de ${game.name} — GameSite` : "Jogo não encontrado — GameSite" };
  } catch {
    return { title: "GameSite" };
  }
}

export default async function NotasPage({ params }: Props) {
  const game = await getJogo((await params).slug);
  if (!game) notFound();

  const { critics, players } = game.ratings;
  const hasAny = critics !== null || players !== null;
  const gap = ratingGap(game.ratings);
  const rows = comparisonRows(game);
  const steam = game.stores.find((s) => s.store === "steam");
  const appId = steam ? steamAppId(steam.url) : null;

  return (
    <article className="relative pt-6">
      {game.heroUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -top-32 -z-10 h-[36rem] w-screen -translate-x-1/2 [mask-image:radial-gradient(ellipse_60%_55%_at_50%_30%,black_20%,transparent_100%)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={game.heroUrl} alt="" className="h-full w-full object-cover opacity-35 blur-3xl saturate-150" />
        </div>
      )}

      <Link
        href={`/jogo/${game.slug}`}
        className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-zinc-300 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
      >
        <span aria-hidden="true">←</span> Voltar para o jogo
      </Link>

      <header className="mt-4 flex items-center gap-4">
        {game.coverUrl && (
          <div className="relative h-24 w-[4.5rem] shrink-0 overflow-hidden rounded-lg shadow-xl ring-1 ring-white/15">
            <Image src={resizeIgdbUrl(game.coverUrl, "cover_big_2x")} alt="" fill sizes="72px" className="object-cover" />
          </div>
        )}
        <div>
          <p aria-hidden="true" className="text-sm font-bold uppercase tracking-wider text-cyan-300">Notas</p>
          <h1 aria-label={`Notas de ${game.name}`} className="font-display text-3xl font-bold text-white sm:text-4xl">
            {game.name}
          </h1>
        </div>
      </header>

      {hasAny ? (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <ScoreGauge label="Crítica" value={critics} unit={["análise", "análises"]} />
            <ScoreGauge label="Jogadores" value={players} unit={["avaliação", "avaliações"]} />
          </div>
          {gap && (
            <p className="mx-auto mt-5 flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-100">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v18M5 7h14M5 7l-3 7a4 4 0 0 0 6 0L5 7zM19 7l-3 7a4 4 0 0 0 6 0l-3-7z" />
              </svg>
              {gap}
            </p>
          )}
          <p className="mx-auto mt-4 max-w-2xl text-center text-xs text-zinc-500">
            A nota da crítica é a média das análises publicadas por sites e revistas; a dos jogadores é a média de quem
            avaliou o jogo no IGDB. Dados do IGDB.
          </p>
        </>
      ) : (
        <p className="mt-8 rounded-2xl border border-white/10 bg-zinc-900/60 p-6 text-center text-zinc-300">
          Este jogo ainda não tem notas.
        </p>
      )}

      {steam && appId !== null && (
        <Suspense fallback={<SteamReviewsSkeleton />}>
          <SteamReviews appId={appId} storeUrl={steam.url} />
        </Suspense>
      )}

      <RatingComparison rows={rows} />

      <section aria-labelledby="onde-ler" className="mt-12">
        <h2 id="onde-ler" className="flex items-center gap-3 font-display text-xl font-bold text-white">
          <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
          Onde ler as análises
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {reviewLinks(game).map((l) => (
            <li key={l.url}>
              <a
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${l.label} (abre em nova aba)`}
                className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-4 font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
              >
                {l.label}
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-white" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17 17 7M9 7h8v8" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
