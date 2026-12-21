import Link from "next/link";
import type { TrendingGame } from "@/lib/catalog/catalog";

export function Hero({ game }: { game: TrendingGame }) {
  return (
    <Link
      href={`/jogo/${game.slug}`}
      className="group relative mt-6 flex h-64 items-end overflow-hidden rounded-xl bg-gradient-to-br from-violet-900 to-slate-900 sm:h-80"
    >
      {game.heroUrl && (
        // Imagem de fundo grande, já no tamanho 1080p do IGDB.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={game.heroUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-105"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
      <div className="relative p-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-violet-300">#1 em alta</span>
        <h1 className="mt-1 text-3xl font-bold text-white sm:text-4xl">{game.name}</h1>
        <p className="mt-1 text-sm text-zinc-300">
          {[game.genres[0], game.rating !== null ? `nota ${game.rating}` : null].filter(Boolean).join(" · ")}
        </p>
      </div>
    </Link>
  );
}
