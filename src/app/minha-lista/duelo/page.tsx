import type { Metadata } from "next";
import Link from "next/link";
import { Duelo } from "@/components/duelo/Duelo";

export const metadata: Metadata = { title: "Duelo de jogos — SavePoint", robots: { index: false } };

export default function DueloPage() {
  return (
    <div className="pt-8">
      <Link href="/minha-lista" className="text-sm text-zinc-400 hover:text-white">
        ← Minha lista
      </Link>
      <h1 className="mt-2 font-menu text-3xl font-semibold text-white sm:text-4xl">Duelo de jogos</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">
        Dois jogos por vez: escolha o que você prefere até sobrar um. Descubra o seu favorito entre os que zerou, ou decida qual jogo da fila começar.
      </p>
      <Duelo />
    </div>
  );
}
