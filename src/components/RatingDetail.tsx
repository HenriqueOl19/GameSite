import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { RatingComparison } from "@/components/RatingComparison";
import { RatingScale } from "@/components/RatingScale";
import { ScoreGauge } from "@/components/ScoreGauge";
import { SteamReviews, SteamReviewsSkeleton } from "@/components/SteamReviews";
import { formatCount } from "@/lib/catalog/detalhes";
import { resizeIgdbUrl } from "@/lib/catalog/images";
import { comparisonRows, ratingGap, reviewLinks } from "@/lib/catalog/notas";
import type { GameDetail } from "@/lib/catalog/types";
import { steamAppId } from "@/lib/steam/reviews";

export type RatingKind = "critica" | "jogadores";

const COPY = {
  critica: {
    title: "Nota da crítica",
    gauge: "Crítica",
    unit: ["análise", "análises"] as [string, string],
    empty: "A crítica ainda não deu nota a este jogo.",
    source:
      "Média das análises publicadas por sites e revistas especializadas, reunidas pelo IGDB. Cada análise vale o mesmo peso.",
  },
  jogadores: {
    title: "Nota dos jogadores",
    gauge: "Jogadores",
    unit: ["avaliação", "avaliações"] as [string, string],
    empty: "Os jogadores ainda não deram nota a este jogo.",
    source: "Média das notas dadas por quem jogou e avaliou o jogo no IGDB.",
  },
} as const;

export const ratingPageTitle = (kind: RatingKind, name: string) => `${COPY[kind].title} de ${name}`;

/** Conteúdo das páginas /critica e /jogadores: cada uma mostra a sua nota e leva à outra. */
export function RatingDetail({ game, kind }: { game: GameDetail; kind: RatingKind }) {
  const copy = COPY[kind];
  const otherKind: RatingKind = kind === "critica" ? "jogadores" : "critica";
  const value = kind === "critica" ? game.ratings.critics : game.ratings.players;
  const other = kind === "critica" ? game.ratings.players : game.ratings.critics;
  const gap = ratingGap(game.ratings);
  const link = reviewLinks(game)[kind === "critica" ? 0 : 1];
  const steam = kind === "jogadores" ? game.stores.find((s) => s.store === "steam") : undefined;
  const appId = steam ? steamAppId(steam.url) : null;
  const otherTitle = COPY[otherKind].title;

  return (
    <article className="relative pt-6">
      {game.heroUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -top-32 -z-10 h-[36rem] w-screen -translate-x-1/2 [mask-image:radial-gradient(ellipse_60%_55%_at_50%_30%,black_20%,transparent_100%)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={game.heroUrl} alt="" className="h-full w-full object-cover opacity-30 blur-3xl saturate-150" />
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
          <p aria-hidden="true" className="text-sm font-bold uppercase tracking-wider text-cyan-300">
            {copy.title}
          </p>
          <h1 aria-label={ratingPageTitle(kind, game.name)} className="font-display text-3xl font-bold text-white sm:text-4xl">
            {game.name}
          </h1>
        </div>
      </header>

      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 sm:p-8">
          {value ? (
            <div className="flex flex-col items-center gap-8">
              <ScoreGauge label={copy.gauge} value={value} unit={copy.unit} />
              <RatingScale score={value.score} />
            </div>
          ) : (
            <p className="py-10 text-center text-zinc-300">{copy.empty}</p>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">De onde vem esta nota</p>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">{copy.source}</p>
          </div>
          <Link
            href={`/jogo/${game.slug}/${otherKind}`}
            aria-label={`${otherTitle}: ${other ? other.score : "sem nota"}. Ver detalhes`}
            className="group flex-1 rounded-2xl border border-white/10 bg-zinc-900/70 p-5 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">{otherTitle}</p>
            <p className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-4xl font-bold text-white">{other ? other.score : "—"}</span>
              {other && <span className="text-sm text-zinc-400">/100 · {formatCount(other.count)} {other.count === 1 ? COPY[otherKind].unit[0] : COPY[otherKind].unit[1]}</span>}
            </p>
            {value && other && gap && <p className="mt-2 text-sm font-semibold text-cyan-300">{gap}</p>}
            <p className="mt-3 text-sm font-semibold text-zinc-300 group-hover:text-white">
              Ver {otherTitle.toLowerCase()} <span aria-hidden="true">→</span>
            </p>
          </Link>
        </div>
      </div>

      {steam && appId !== null && (
        <Suspense fallback={<SteamReviewsSkeleton />}>
          <SteamReviews appId={appId} storeUrl={steam.url} />
        </Suspense>
      )}

      <RatingComparison rows={comparisonRows(game)} />

      <section aria-labelledby="onde-ler" className="mt-12">
        <h2 id="onde-ler" className="flex items-center gap-3 font-display text-xl font-bold text-white">
          <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
          {kind === "critica" ? "Onde ler as análises" : "Onde ler mais avaliações"}
        </h2>
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${link.label} (abre em nova aba)`}
          className="group mt-4 flex max-w-md items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-4 font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          {link.label}
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-white" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 17 17 7M9 7h8v8" />
          </svg>
        </a>
      </section>
    </article>
  );
}
