import type { GameSummary } from "@/lib/catalog/types";
import { GameCard } from "./GameCard";
import { RowScroller } from "./RowScroller";

export function GameRow({ title, games, ranked = false }: { title: string; games: GameSummary[]; ranked?: boolean }) {
  if (games.length === 0) return null;
  return (
    <section className="mt-12">
      <h2 className="mb-4 flex items-center gap-3 font-display text-lg font-bold text-white sm:text-xl">
        <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
        {title}
      </h2>
      <RowScroller label={title}>
        {games.map((game, i) => (
          <li key={game.id} className={`shrink-0 snap-start ${ranked ? "w-44 sm:w-52" : "w-36 sm:w-40"}`}>
            <GameCard game={game} rank={ranked ? i + 1 : undefined} />
          </li>
        ))}
      </RowScroller>
    </section>
  );
}
