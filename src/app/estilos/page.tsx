import type { Metadata } from "next";
import Link from "next/link";
import { STYLES } from "@/lib/catalog/styles";
import type { StyleSource } from "@/lib/catalog/types";

export const revalidate = 21600;
export const metadata: Metadata = { title: "Todos os estilos — SavePoint" };

const GROUPS: { source: StyleSource; title: string; type: string }[] = [
  { source: "genre", title: "Gêneros", type: "Gênero" },
  { source: "theme", title: "Temas", type: "Tema" },
  { source: "keyword", title: "Estilos", type: "Estilo" },
];

export default function EstilosPage() {
  return (
    <div className="pt-8">
      <header className="relative">
        <span aria-hidden="true" className="bg-brand-gradient absolute -left-4 top-1 h-9 w-1 rounded-full" />
        <h1 className="font-display text-4xl font-bold text-white">Todos os estilos</h1>
        <p className="mt-2 max-w-2xl text-zinc-400">Escolha um estilo para ver os jogos em alta, os mais bem avaliados e os lançamentos dele.</p>
      </header>
      {GROUPS.map(({ source, title, type }) => {
        const styles = STYLES.filter((s) => s.source === source).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
        return (
          <section key={source} aria-labelledby={`grupo-${source}`} className="mt-10">
            <h2 id={`grupo-${source}`} className="mb-4 flex items-center gap-3 font-display text-xl font-bold text-white">
              <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
              {title}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {styles.map((style) => (
                <li key={style.slug}>
                  <Link
                    href={`/estilo/${style.slug}`}
                    className="group flex h-full flex-col rounded-xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                  >
                    <span className="font-semibold text-zinc-100 group-hover:text-white">{style.name}</span>
                    <span className="mt-1 line-clamp-2 text-sm text-zinc-400">{style.description ?? type}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
