import type { Metadata } from "next";
import Link from "next/link";
import { TierList } from "@/components/tierlist/TierList";

export const metadata: Metadata = { title: "Minha tier list — SavePoint", robots: { index: false } };

export default function TierListPage() {
  return (
    <div className="pt-8">
      <Link href="/minha-lista" className="text-sm text-zinc-400 hover:text-white">
        ← Minha lista
      </Link>
      <h1 className="mt-2 font-menu text-3xl font-semibold text-white sm:text-4xl">Minha tier list</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">
        Dê nota aos jogos que você zerou: clique no jogo e depois na fileira, ou arraste no computador. Depois, compartilhe a imagem.
      </p>
      <TierList />
    </div>
  );
}
