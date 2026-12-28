import type { Metadata } from "next";
import { ComecarRedirect } from "@/components/comecar/ComecarRedirect";
import { MatchDeck } from "@/components/match/MatchDeck";
import { getBaralhoMatch } from "@/lib/catalog/catalog";
import type { GameSummary } from "@/lib/catalog/types";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Match de jogos: ache jogos parecidos com os que você curte — SavePoint",
  description: "Arraste capas de jogos para a direita ou para a esquerda, monte sua lista em um minuto e ganhe sugestões de jogos parecidos com os que você curtiu.",
  alternates: { canonical: "/match" },
};

export default async function MatchPage() {
  let deck: GameSummary[] = [];
  try {
    deck = await getBaralhoMatch();
  } catch {
    deck = [];
  }
  return (
    <div className="pt-8">
      <ComecarRedirect />
      <div className="text-center">
        <h1 className="font-menu text-3xl font-semibold text-white sm:text-4xl">Match de jogos</h1>
        <p className="mx-auto mt-2 max-w-xl text-zinc-400">
          Para a direita, vai para a sua lista. Para a esquerda, fica para depois. No fim, você ganha uma lista de jogos parecidos com os que curtiu.
        </p>
      </div>
      {deck.length > 0 ? (
        <MatchDeck deck={deck} />
      ) : (
        <p role="alert" className="mt-8 text-center text-rose-300">
          Não foi possível embaralhar os jogos agora. Tente de novo em alguns minutos.
        </p>
      )}
    </div>
  );
}
