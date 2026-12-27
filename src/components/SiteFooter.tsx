import Link from "next/link";
import { Cris } from "./Cris";

const LINKS = [
  { href: "/em-alta", label: "Em alta" },
  { href: "/lancamentos", label: "Lançamentos" },
  { href: "/promocoes", label: "Promoções" },
  { href: "/minha-lista", label: "Minha lista" },
  { href: "/privacidade", label: "Privacidade" },
];

/** Rodapé: o Cris, os atalhos principais e o crédito do IGDB. */
export function SiteFooter() {
  return (
    <footer className="border-t-2 border-zinc-800 bg-zinc-950/60">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-4 px-4 py-6">
        <div className="flex items-center gap-3">
          <Cris className="h-9 w-8" />
          <p className="text-xs text-zinc-400">
            <span className="font-pixel block text-cyan-300">SavePoint</span>
            Seu progresso fica salvo neste navegador.
          </p>
        </div>
        <nav aria-label="Rodapé" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-zinc-300 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300">
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="text-xs text-zinc-500 sm:ml-auto">
          Dados de jogos fornecidos pelo{" "}
          <a href="https://www.igdb.com" className="underline hover:text-zinc-300" target="_blank" rel="noreferrer">
            IGDB
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
