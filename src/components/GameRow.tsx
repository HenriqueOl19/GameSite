import type { GameSummary } from "@/lib/catalog/types";
import { GameCard } from "./GameCard";
import { RowScroller } from "./RowScroller";

export function GameRow({
  title,
  games,
  ranked = false,
  captions,
  notice,
  actions,
}: {
  title: string;
  games: GameSummary[];
  ranked?: boolean;
  /** Uma linha curta embaixo de cada card, na mesma ordem dos jogos. */
  captions?: string[];
  /** Aviso logo abaixo do título. */
  notice?: React.ReactNode;
  /** Ação embaixo de cada card (ex.: "Não curti"). */
  actions?: (game: GameSummary) => React.ReactNode;
}) {
  if (games.length === 0) return null;
  return (
    <section className="mt-12">
      <h2 className="mb-4 tab">
        {title}
      </h2>
      {notice}
      <RowScroller>
        {games.map((game, i) => (
          <li key={game.id} className={`shrink-0 snap-start ${ranked ? "w-52 sm:w-60" : "w-36 sm:w-40"}`}>
            <GameCard game={game} rank={ranked ? i + 1 : undefined} />
            {captions?.[i] && <p className="mt-1.5 text-xs font-medium text-zinc-400">{captions[i]}</p>}
            {actions?.(game)}
          </li>
        ))}
      </RowScroller>
    </section>
  );
}
