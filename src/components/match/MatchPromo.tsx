import Link from "next/link";

/** Chamada do Match de jogos na página inicial. */
export function MatchPromo() {
  return (
    <section aria-labelledby="match-promo" className="relative mt-10 overflow-hidden rounded-3xl border border-white/10 bg-zinc-950">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-zinc-900"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-6 px-6 py-7 sm:px-10">
        <div className="max-w-lg">
          <p className="text-sm font-semibold text-emerald-300">Novo no SavePoint</p>
          <h2 id="match-promo" className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Ache jogos parecidos com os que você curte
          </h2>
          <p className="mt-2 text-zinc-300">Arraste capas de jogos no Match: o que você curtir vai para a sua lista, e no fim sai uma lista de jogos parecidos com os que você curtiu.</p>
          <Link
            href="/match"
            className="bg-brand-gradient mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-bold text-zinc-950 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            Jogar o Match
          </Link>
        </div>
        <div aria-hidden="true" className="relative mr-6 hidden h-40 w-44 sm:block">
          <span className="absolute left-0 top-3 h-36 w-28 -rotate-12 rounded-2xl border border-white/10 bg-violet-500/35" />
          <span className="absolute left-14 top-0 h-36 w-28 rotate-6 rounded-2xl border border-white/15 bg-cyan-400/45 shadow-2xl shadow-black/50" />
          <span className="absolute -right-2 top-24 grid h-12 w-12 place-items-center rounded-full border-2 border-emerald-400/80 bg-zinc-950 text-xl text-emerald-300">♥</span>
          <span className="absolute -left-3 top-24 grid h-10 w-10 place-items-center rounded-full border-2 border-rose-400/80 bg-zinc-950 text-rose-300">✕</span>
        </div>
      </div>
    </section>
  );
}
