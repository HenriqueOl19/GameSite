import Image from "next/image";
import Link from "next/link";
import type { GameExtras as Extras, GameSummary } from "@/lib/catalog/types";

const GROUPS: { key: keyof Extras; title: string }[] = [
  { key: "expansions", title: "Expansões" },
  { key: "dlcs", title: "DLCs" },
  { key: "remakes", title: "Remakes e remasterizações" },
];

function ExtraItem({ game }: { game: GameSummary }) {
  return (
    <li>
      <Link
        href={`/jogo/${game.slug}`}
        className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-2 pr-4 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md bg-zinc-800">
          {game.coverUrl && <Image src={game.coverUrl} alt="" fill sizes="48px" className="object-cover" />}
        </span>
        <span className="min-w-0">
          <span className="line-clamp-2 text-sm font-semibold text-zinc-100">{game.name}</span>
          {game.year && <span className="text-xs text-zinc-400">{game.year}</span>}
        </span>
      </Link>
    </li>
  );
}

/** Expansões, DLCs e remakes do jogo, cada grupo só aparece se tiver itens. */
export function GameExtras({ extras }: { extras: Extras }) {
  const groups = GROUPS.filter((g) => extras[g.key].length > 0);
  if (groups.length === 0) return null;
  return (
    <section aria-labelledby="extras-titulo" className="mt-12">
      <h2 id="extras-titulo" className="mb-4 flex items-center gap-3 font-display text-lg font-bold text-white sm:text-xl">
        <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
        Expansões e conteúdo extra
      </h2>
      <div className="space-y-5">
        {groups.map((g) => (
          <div key={g.key}>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-zinc-300">{g.title}</h3>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {extras[g.key].map((game) => (
                <ExtraItem key={game.id} game={game} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
