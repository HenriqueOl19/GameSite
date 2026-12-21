import type { Metadata } from "next";
import { GameCard } from "@/components/GameCard";
import { getEmAlta } from "@/lib/catalog/catalog";

export const revalidate = 21600;
export const metadata: Metadata = { title: "Em alta agora — GameSite" };

export default async function EmAltaPage() {
  // Se o IGDB falhar, o erro sobe: o cache continua servindo a última versão boa, ou aparece a página de erro.
  const games = await getEmAlta(50);
  return (
    <div className="pt-8">
      <header className="relative">
        <span aria-hidden="true" className="bg-brand-gradient absolute -left-4 top-1 h-9 w-1 rounded-full" />
        <h1 className="font-display text-4xl font-bold text-white">Em alta agora</h1>
        <p className="mt-2 max-w-2xl text-zinc-400">Os jogos lançados nos últimos 12 meses que mais gente está jogando agora.</p>
      </header>
      <ol className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
        {games.map((game, i) => (
          <li key={game.id}>
            <GameCard game={game} rank={i + 1} />
          </li>
        ))}
      </ol>
    </div>
  );
}
