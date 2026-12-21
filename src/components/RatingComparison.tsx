import Link from "next/link";
import type { ComparisonRow } from "@/lib/catalog/notas";

const TICKS = [50, 75, 90];

/**
 * Barras horizontais com a nota geral (0–100). Uma série só: as barras são cinza e o jogo
 * da página aparece na cor da marca. Nome e número ficam escritos em cada barra.
 */
export function RatingComparison({ rows }: { rows: ComparisonRow[] }) {
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby="comparacao" className="mt-12">
      <h2 id="comparacao" className="flex items-center gap-3 font-display text-xl font-bold text-white">
        <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
        Comparado com jogos parecidos
      </h2>
      <p className="mt-1 text-sm text-zinc-400">Nota geral (0 a 100) deste jogo e dos jogos da mesma franquia e do mesmo estúdio.</p>
      <div className="mt-5 rounded-2xl border border-white/10 bg-zinc-900/60 p-4 sm:p-6">
        <ol className="space-y-0.5">
          {rows.map((row) => (
            <li key={row.id}>
              <Link
                href={`/jogo/${row.slug}`}
                aria-label={`${row.name}: ${row.rating}${row.current ? " (este jogo)" : ""}`}
                aria-current={row.current ? "page" : undefined}
                className="group grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:grid-cols-[minmax(0,14rem)_1fr_2.5rem]"
              >
                <span className={`truncate text-sm ${row.current ? "font-bold text-white" : "text-zinc-300 group-hover:text-white"}`}>
                  {row.name}
                </span>
                <span className="relative h-3 rounded-full bg-white/5">
                  {TICKS.map((t) => (
                    <span key={t} aria-hidden="true" className="absolute inset-y-0 w-px bg-white/10" style={{ left: `${t}%` }} />
                  ))}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-0 left-0 rounded-r-[4px] ${
                      row.current ? "bg-brand-gradient shadow-[0_0_12px_rgb(139_92_246/0.5)]" : "bg-zinc-500 group-hover:bg-zinc-400"
                    }`}
                    style={{ width: `${row.rating}%` }}
                  />
                </span>
                <span className={`text-right text-sm tabular-nums ${row.current ? "font-bold text-white" : "text-zinc-300"}`}>
                  {row.rating}
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <div aria-hidden="true" className="mt-2 grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] gap-3 px-2 sm:grid-cols-[minmax(0,14rem)_1fr_2.5rem]">
          <span />
          <span className="relative h-4 text-[10px] text-zinc-500">
            {TICKS.map((t) => (
              <span key={t} className="absolute -translate-x-1/2" style={{ left: `${t}%` }}>
                {t}
              </span>
            ))}
          </span>
          <span />
        </div>
      </div>
    </section>
  );
}
