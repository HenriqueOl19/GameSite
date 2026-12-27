import type { Metadata } from "next";
import Link from "next/link";
import { Ferias } from "@/components/ferias/Ferias";

export const metadata: Metadata = { title: "Calculadora de férias — SavePoint", robots: { index: false } };

export default function FeriasPage() {
  return (
    <div className="pt-8">
      <Link href="/minha-lista" className="text-sm text-zinc-400 hover:text-white">
        ← Minha lista
      </Link>
      <h1 className="mt-2 font-menu text-3xl font-semibold text-white sm:text-4xl">Calculadora de férias</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">
        Quantos dias de folga você tem? Veja o que dá para zerar da sua fila, em que dia termina cada jogo e onde você para.
      </p>
      <Ferias />
    </div>
  );
}
