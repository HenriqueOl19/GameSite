import Image from "next/image";
import Link from "next/link";
import type { GameSummary } from "@/lib/catalog/types";

export function GameCard({ game }: { game: GameSummary }) {
  return (
    <Link href={`/jogo/${game.slug}`} className="group block w-full">
      <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-zinc-800 ring-1 ring-white/5 transition group-hover:ring-violet-400/60">
        {game.coverUrl ? (
          <Image
            src={game.coverUrl}
            alt={game.name}
            fill
            sizes="(max-width: 640px) 40vw, 180px"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            data-testid="cover-placeholder"
            className="flex h-full items-end bg-gradient-to-br from-zinc-700 to-zinc-900 p-2 text-sm font-medium text-zinc-300"
          >
            {game.name}
          </div>
        )}
        {game.rating !== null && (
          <span className="absolute right-1.5 top-1.5 rounded bg-emerald-700/90 px-1.5 py-0.5 text-xs font-bold text-white">
            {game.rating}
          </span>
        )}
      </div>
      <p className="mt-2 truncate text-sm font-medium text-zinc-100">{game.name}</p>
      {game.year !== null && <p className="text-xs text-zinc-500">{game.year}</p>}
    </Link>
  );
}
