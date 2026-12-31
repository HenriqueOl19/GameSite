import type { Metadata } from "next";
import Link from "next/link";
import { ListData } from "@/components/ListData";

export const metadata: Metadata = { title: "Importar e baixar minha lista — SavePoint", robots: { index: false } };

export default function DadosPage() {
  return (
    <div className="pt-8">
      <Link href="/minha-lista" className="text-sm text-zinc-400 hover:text-white">
        ← Minha lista
      </Link>
      <h1 className="mt-2 font-menu text-3xl font-semibold text-white sm:text-4xl">Importar e baixar</h1>
      <ListData />
      <p className="mt-12 text-xs text-zinc-500">
        Usa a lista deste navegador. Conectado com o Google, o que você importar também vai para a sua conta.
      </p>
    </div>
  );
}
