import type { Metadata } from "next";
import Link from "next/link";
import { Conquistas } from "@/components/conquistas/Conquistas";

export const metadata: Metadata = { title: "Minhas conquistas — SavePoint", robots: { index: false } };

export default function ConquistasPage() {
  return (
    <div className="pt-8">
      <Link href="/minha-lista" className="text-sm text-zinc-400 hover:text-white">
        ← Minha lista
      </Link>
      <h1 className="mt-2 font-menu text-3xl font-semibold text-white sm:text-4xl">Minhas conquistas</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">Defina uma meta para o ano, mantenha a sequência e desbloqueie selos marcando jogos como Zerei.</p>
      <Conquistas />
    </div>
  );
}
