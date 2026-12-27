import type { Metadata } from "next";
import Link from "next/link";
import { ListEditor } from "@/components/listas/ListEditor";

export const metadata: Metadata = { title: "Criar lista — SavePoint", robots: { index: false } };

export default function NovaListaPage() {
  return (
    <div className="pt-8">
      <Link href="/listas" className="text-sm text-zinc-400 hover:text-white">
        ← Listas da comunidade
      </Link>
      <h1 className="mt-2 font-menu text-3xl font-semibold text-white sm:text-4xl">Criar lista</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">Escolha um tema, junte os jogos e conte por que cada um está ali. Listas públicas aparecem para todo mundo e no Google.</p>
      <ListEditor />
    </div>
  );
}
