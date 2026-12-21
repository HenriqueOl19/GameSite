import type { GameSummary } from "@/lib/catalog/types";
import { GameCard } from "./GameCard";

export function GameRow({ title, games }: { title: string; games: GameSummary[] }) {
  if (games.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-violet-300">{title}</h2>
      <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
        {games.map((game) => (
          <li key={game.id} className="w-36 shrink-0 snap-start sm:w-40">
            <GameCard game={game} />
          </li>
        ))}
      </ul>
    </section>
  );
}
