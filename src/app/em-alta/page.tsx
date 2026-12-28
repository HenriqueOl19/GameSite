import type { Metadata } from "next";
import { GameCard } from "@/components/GameCard";
import { PlatformFilter } from "@/components/PlatformFilter";
import { getEmAlta } from "@/lib/catalog/catalog";
import { resolvePlatforms } from "@/lib/plataformas/consoles";
import { getMyConsoles } from "@/lib/plataformas/consolesServidor";

export const metadata: Metadata = {
  title: "Em alta agora — SavePoint",
  description: "Os jogos mais jogados e comentados do momento, com nota, tempo para zerar e preço nas lojas brasileiras.",
  alternates: { canonical: "/em-alta" },
};

type Props = { searchParams: Promise<{ plataforma?: string | string[] }> };

export default async function EmAltaPage({ searchParams }: Props) {
  const mine = await getMyConsoles();
  const { families, active } = resolvePlatforms((await searchParams).plataforma, mine);
  // Se o IGDB falhar, o erro sobe: o cache continua servindo a última versão boa, ou aparece a página de erro.
  const games = await getEmAlta(50, undefined, families);
  return (
    <div className="pt-8">
      <header className="relative">
        <h1 className="font-menu text-4xl font-semibold text-white">Em alta agora</h1>
        <p className="mt-2 max-w-2xl text-zinc-400">Os jogos lançados nos últimos 12 meses que mais gente está jogando agora.</p>
      </header>
      <PlatformFilter basePath="/em-alta" active={active} mine={mine} />
      {games.length === 0 && <p className="mt-8 text-zinc-400">Nenhum jogo por aqui agora.</p>}
      <ol className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
        {games.map((game, i) => (
          <li key={game.id}>
            <GameCard game={game} rank={i + 1} eager={i < 2} />
          </li>
        ))}
      </ol>
    </div>
  );
}
