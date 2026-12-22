import Image from "next/image";
import Link from "next/link";
import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { ratingTone, type RatingTone } from "@/lib/catalog/rating";
import type { GameSummary } from "@/lib/catalog/types";
import { CardActions } from "./CardActions";
import { PlatformIcon } from "./PlatformIcon";

const TONE_CLASS: Record<RatingTone, string> = {
  high: "bg-emerald-600 text-white",
  mid: "bg-amber-500 text-zinc-950",
  low: "bg-rose-600 text-white",
};

export function RatingBadge({
  rating,
  className = "",
}: {
  rating: number | null;
  className?: string;
}) {
  const tone = ratingTone(rating);
  if (rating === null || tone === null) return null;
  return (
    <span
      data-tone={tone}
      className={`rounded-md px-1.5 py-0.5 text-xs font-bold shadow-sm ${TONE_CLASS[tone]} ${className}`}
    >
      {rating}
    </span>
  );
}

export function GameCard({
  game,
  rank,
  subtitle,
  badge,
  hideSave = false,
}: {
  game: GameSummary;
  rank?: number;
  subtitle?: string;
  badge?: string;
  /** Na Minha lista o coração sai do card (a página tem seu próprio "Remover"). */
  hideSave?: boolean;
}) {
  const genre = game.genres[0];
  const platforms = game.platformFamilies
    .map((f) => PLATFORM_LABEL[f])
    .join(", ");
  // No Top 10 o aria-label substitui o conteúdo do link, então as plataformas entram nele também.
  const rankLabel = rank
    ? `${rank}º lugar: ${game.name}${platforms ? `. Disponível em: ${platforms}` : ""}`
    : undefined;

  return (
    <div className="group/card relative w-full">
    <Link
      href={`/jogo/${game.slug}`}
      aria-label={rankLabel}
      className={`group relative w-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${rank === undefined ? "block" : "grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-1 sm:grid-cols-[4.25rem_minmax(0,1fr)]"}`}
    >
      {/* Ranking: o número avança um pouco sobre a borda da capa (na frente dela),
          com uma sombra suave. A coluna tem largura fixa, então todas as capas ficam do mesmo tamanho. */}
      {rank !== undefined && (
        <span
          aria-hidden="true"
          className="text-brand-gradient pointer-events-none relative z-10 col-start-1 row-start-1 -mr-6 self-end justify-self-end select-none pb-0.5 sm:-mr-7 font-display text-[4.5rem] font-bold leading-[0.75] tracking-[-0.06em] drop-shadow-[0_4px_12px_rgb(0_0_0/0.6)] sm:text-[5.5rem]"
        >
          {rank}
        </span>
      )}
      <div className="relative col-start-2 row-start-1 aspect-[3/4] overflow-hidden rounded-xl bg-zinc-800 shadow-lg shadow-black/40 ring-1 ring-white/10 transition duration-300 ease-out group-hover:-translate-y-1 group-hover:shadow-xl group-hover:shadow-violet-500/20 group-hover:ring-violet-400/50 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
        {game.coverUrl ? (
          <Image
            src={game.coverUrl}
            alt={game.name}
            fill
            sizes="(max-width: 640px) 40vw, 180px"
            className="object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none"
          />
        ) : (
          <div
            data-testid="cover-placeholder"
            className="flex h-full items-end bg-gradient-to-br from-violet-900/60 via-zinc-800 to-zinc-900 p-3 text-sm font-medium text-zinc-200"
          >
            {game.name}
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
        <RatingBadge rating={game.rating} className="absolute right-2 top-2" />
        {badge && (
          <span className="bg-brand-gradient absolute bottom-2 left-2 rounded-full px-2 py-0.5 text-[11px] font-bold text-white shadow-lg shadow-black/50">
            {badge}
          </span>
        )}
      </div>
      <div className="col-start-2 min-w-0">
        <p className="mt-2.5 truncate text-sm font-semibold text-zinc-100 group-hover:text-white">
          {game.name}
        </p>
        {subtitle ? (
          <p className="truncate text-xs font-medium text-cyan-300/90">
            {subtitle}
          </p>
        ) : (
          (genre || game.year !== null) && (
            <p className="flex gap-1 truncate text-xs text-zinc-500">
              {genre && <span className="truncate">{genre}</span>}
              {genre && game.year !== null && <span aria-hidden="true">·</span>}
              {game.year !== null && <span>{game.year}</span>}
            </p>
          )
        )}
        {game.platformFamilies.length > 0 && (
          <p className="mt-1 flex items-center gap-1.5 text-zinc-400">
            <span className="sr-only">Disponível em: {platforms}</span>
            {game.platformFamilies.map((f) => (
              <PlatformIcon key={f} family={f} className="h-3.5 w-3.5" />
            ))}
          </p>
        )}
      </div>
    </Link>
      {/* Ao lado do link (nunca dentro): botões dentro de <a> não são válidos. Com ranking, alinham à capa. */}
      <CardActions game={game} showSave={!hideSave} className={rank === undefined ? "left-2 top-2" : "left-[4.25rem] top-2 sm:left-[5rem]"} />
    </div>
  );
}
