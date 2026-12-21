import type { Metadata } from "next";
import Link from "next/link";
import { GameGrid } from "@/components/GameGrid";
import { buscarJogos } from "@/lib/catalog/catalog";
import { searchStyles } from "@/lib/catalog/styles";

type Props = { searchParams: Promise<{ q?: string | string[] }> };

const readQuery = async (searchParams: Props["searchParams"]) => {
  const q = (await searchParams).q;
  return (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = await readQuery(searchParams);
  return { title: q ? `Busca: ${q} — GameSite` : "Busca — GameSite" };
}

export default async function SearchPage({ searchParams }: Props) {
  const q = await readQuery(searchParams);

  if (q.length < 2) {
    return <p className="pt-10 text-zinc-400">Digite pelo menos 2 letras para buscar.</p>;
  }

  const styles = searchStyles(q, 10);
  const found = await buscarJogos(q, 30).then(
    (games) => ({ games, failed: false }),
    () => ({ games: [], failed: true }),
  );
  const { games, failed } = found;

  return (
    <div className="pt-8">
      <h1 className="font-display text-3xl font-bold text-white">Resultados para &ldquo;{q}&rdquo;</h1>

      {failed && (
        <p className="mt-6 rounded-md bg-zinc-900 p-4 text-zinc-300">Não foi possível carregar os jogos agora.</p>
      )}

      {!failed && styles.length === 0 && games.length === 0 && (
        <p className="mt-6 text-zinc-400">Nada encontrado para &quot;{q}&quot;.</p>
      )}

      {styles.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-violet-300">Estilos</h2>
          <ul className="flex flex-wrap gap-2">
            {styles.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/estilo/${s.slug}`}
                  className="rounded-full bg-zinc-800 px-3 py-1.5 text-sm text-zinc-200 hover:bg-violet-700"
                >
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {games.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-violet-300">Jogos</h2>
          <GameGrid games={games} />
        </section>
      )}
    </div>
  );
}
