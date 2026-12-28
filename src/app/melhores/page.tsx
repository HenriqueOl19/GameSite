import type { Metadata } from "next";
import Link from "next/link";
import { bestYears } from "@/lib/catalog/anos";

export const revalidate = 86400;
export const metadata: Metadata = {
  title: "Melhores jogos de cada ano, de 1980 até hoje — SavePoint",
  description: "O ranking dos jogos mais bem avaliados de cada ano, pelas notas da crítica e dos jogadores.",
  alternates: { canonical: "/melhores" },
};

export default function MelhoresPage() {
  const byDecade = new Map<number, number[]>();
  for (const y of bestYears()) {
    const d = Math.floor(y / 10) * 10;
    byDecade.set(d, [...(byDecade.get(d) ?? []), y]);
  }
  return (
    <div className="pt-8">
      <h1 className="font-menu text-4xl font-semibold text-white">Melhores jogos de cada ano</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">Escolha um ano para ver os jogos lançados nele com as melhores notas da crítica e dos jogadores.</p>
      {[...byDecade].map(([decade, years]) => (
        <section key={decade} aria-labelledby={`anos-${decade}`} className="mt-8">
          <h2 id={`anos-${decade}`} className="tab">
            Anos <span className="font-display font-bold tabular-nums">{decade}</span>
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {years.map((y) => (
              <li key={y}>
                <Link
                  href={`/melhores/${y}`}
                  className="inline-block pixel-corners border border-white/10 bg-white/5 px-4 py-2 font-display font-bold text-zinc-100 tabular-nums hover:border-cyan-300/60 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
                >
                  {y}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
