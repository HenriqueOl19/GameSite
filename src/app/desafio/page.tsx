import type { Metadata } from "next";
import { DailyChallenge } from "@/components/desafio/DailyChallenge";
import { MAX_TRIES } from "@/lib/desafio/dia";

export const metadata: Metadata = {
  title: "Que jogo é esse? Desafio diário — SavePoint",
  description: "Todo dia uma capa de jogo pixelada. Você tem 6 tentativas para adivinhar, e a imagem fica mais nítida a cada erro.",
  alternates: { canonical: "/desafio" },
};

export default function DesafioPage() {
  return (
    <div className="pt-8">
      <div className="text-center">
        <h1 className="font-menu text-3xl font-semibold text-white sm:text-4xl">Que jogo é esse?</h1>
        <p className="mx-auto mt-2 max-w-xl text-zinc-400">
          Uma capa por dia, a mesma para todo mundo. Você tem {MAX_TRIES} tentativas, e a imagem fica mais nítida a cada erro.
        </p>
      </div>
      <DailyChallenge />
    </div>
  );
}
