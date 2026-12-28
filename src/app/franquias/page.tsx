import type { Metadata } from "next";
import Link from "next/link";
import { FRANQUIAS } from "@/lib/catalog/franquias";

export const metadata: Metadata = {
  title: "Franquias de jogos: a ordem de lançamento de cada série — SavePoint",
  description: "Zelda, Resident Evil, Final Fantasy, Mario e outras séries famosas, com todos os jogos em ordem de lançamento e a nota de cada um.",
  alternates: { canonical: "/franquias" },
};

export default function FranquiasPage() {
  const sorted = [...FRANQUIAS].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  return (
    <div className="pt-8">
      <h1 className="font-menu text-4xl font-semibold text-white">Franquias</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">
        Todos os jogos de cada série em ordem de lançamento, com a nota de cada um. Na página de qualquer jogo, o link fica embaixo de &ldquo;Da mesma franquia&rdquo;.
      </p>
      <ul aria-label="Franquias" className="mt-8 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((f) => (
          <li key={f.slug}>
            <Link
              href={`/franquia/${f.slug}`}
              className="block pixel-corners border border-white/10 bg-white/5 px-4 py-3 font-semibold text-zinc-100 hover:border-cyan-300/60 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              {f.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
