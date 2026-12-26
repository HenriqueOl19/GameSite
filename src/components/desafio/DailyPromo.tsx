import Link from "next/link";

/** Chamada do desafio diário na página inicial. */
export function DailyPromo() {
  return (
    <Link
      href="/desafio"
      className="group mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300/20 bg-gradient-to-r from-amber-400/10 via-zinc-950 to-zinc-950 px-6 py-4 hover:border-amber-300/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
    >
      <span className="flex items-center gap-4">
        <span aria-hidden="true" className="grid h-11 w-11 grid-cols-3 gap-0.5 overflow-hidden rounded-lg">
          {["bg-amber-400", "bg-violet-500", "bg-cyan-400", "bg-rose-500", "bg-amber-300", "bg-emerald-400", "bg-violet-400", "bg-cyan-500", "bg-amber-500"].map((c, i) => (
            <span key={i} className={c} />
          ))}
        </span>
        <span>
          <span className="block text-xs font-semibold text-amber-200">Desafio diário</span>
          <span className="block font-display text-lg font-bold text-white">Que jogo é esse?</span>
        </span>
      </span>
      <span className="text-sm font-semibold text-amber-100 group-hover:text-white">Adivinhar pela capa</span>
    </Link>
  );
}
