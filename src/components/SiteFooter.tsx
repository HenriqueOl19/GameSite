import Link from "next/link";
import { Cris } from "./Cris";

const GROUPS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Descobrir",
    links: [
      { href: "/em-alta", label: "Em alta" },
      { href: "/lancamentos", label: "Lançamentos" },
      { href: "/lancamentos/calendario", label: "Calendário" },
      { href: "/promocoes", label: "Promoções" },
      { href: "/estilos", label: "Estilos" },
      { href: "/franquias", label: "Franquias" },
      { href: "/melhores", label: "Melhores do ano" },
    ],
  },
  {
    title: "Plataformas",
    links: [
      { href: "/plataforma/pc", label: "PC" },
      { href: "/plataforma/playstation", label: "PlayStation" },
      { href: "/plataforma/xbox", label: "Xbox" },
      { href: "/plataforma/nintendo", label: "Nintendo" },
      { href: "/plataforma/celular", label: "Celular" },
    ],
  },
  {
    title: "Jogar",
    links: [
      { href: "/match", label: "Match de jogos" },
      { href: "/desafio", label: "Desafio diário" },
      { href: "/minha-lista", label: "Minha lista" },
    ],
  },
  {
    title: "Comunidade",
    links: [
      { href: "/listas", label: "Listas" },
      { href: "/clube", label: "Clube do jogo do mês" },
    ],
  },
  {
    title: "O site",
    links: [
      { href: "/sobre", label: "Sobre o SavePoint" },
      { href: "/privacidade", label: "Privacidade" },
    ],
  },
];

/** Rodapé: o Cris, os atalhos por grupo e a linha de créditos (IGDB e marcas). */
export function SiteFooter() {
  return (
    <footer className="border-t-2 border-zinc-800 bg-zinc-950/60">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-8 sm:grid-cols-[minmax(0,14rem)_1fr]">
          <div className="flex items-start gap-3">
            <Cris className="h-9 w-8 shrink-0" />
            <p className="text-xs text-zinc-400">
              <span className="font-pixel block text-cyan-300">SavePoint</span>
              Para decidir o que jogar. Seu progresso fica salvo neste navegador.
            </p>
          </div>
          <nav aria-label="Rodapé" className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
            {GROUPS.map((g) => (
              <div key={g.title}>
                <h2 className="font-menu text-sm font-semibold text-zinc-100">{g.title}</h2>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-zinc-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-1 border-t border-zinc-800 pt-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} SavePoint. Projeto sem fins lucrativos.</p>
          <p>
            Dados de jogos fornecidos pelo{" "}
            <a href="https://www.igdb.com" className="underline hover:text-zinc-300" target="_blank" rel="noreferrer">
              IGDB
            </a>
            . Nomes, capas e marcas pertencem aos seus donos.
          </p>
        </div>
      </div>
    </footer>
  );
}
