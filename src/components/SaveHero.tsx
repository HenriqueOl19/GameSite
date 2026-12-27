import Link from "next/link";

const MOTES = [
  { left: "44%", top: "70%", size: "h-1.5 w-1.5", color: "bg-cyan-200", delay: "0s" },
  { left: "58%", top: "64%", size: "h-1 w-1", color: "bg-violet-400", delay: "1.3s" },
  { left: "51%", top: "76%", size: "h-1.5 w-1.5", color: "bg-zinc-100", delay: "2.6s" },
  { left: "38%", top: "62%", size: "h-1 w-1", color: "bg-cyan-400", delay: "0.7s" },
];

/** Abertura da home: o cristal de save flutuando, com o convite para a lista e para o Match. */
export function SaveHero() {
  return (
    <section className="mt-6 flex items-center gap-6">
      <div className="min-w-0 flex-1">
        <p className="font-pixel text-sm text-cyan-300">Jogo salvo</p>
        <h2 className="mt-2 font-display text-3xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl">
          Seu progresso fica salvo aqui.
        </h2>
        <p className="mt-3 max-w-xl text-base text-zinc-300 sm:text-lg">
          Marque o que está jogando, o que zerou e o que quer jogar. A gente lembra por você.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/minha-lista"
            className="bg-brand-gradient pixel-corners px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            Abrir minha lista
          </Link>
          <Link
            href="/match"
            className="pixel-corners bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            Achar um jogo novo
          </Link>
        </div>
      </div>
      <div aria-hidden="true" className="relative hidden h-56 w-64 shrink-0 sm:block">
        <div className="animate-crystal-glow absolute left-1/2 top-1/2 -ml-28 -mt-28 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgb(255_179_71/0.45),rgb(255_111_145/0.12)_55%,transparent_70%)]" />
        <div className="absolute bottom-4 left-1/2 -ml-16 h-5 w-32 rounded-[50%] border-2 border-violet-500/60" />
        <svg viewBox="0 0 140 210" className="animate-crystal absolute left-1/2 top-2 -ml-[46px] h-[138px] w-[92px]">
          <path d="M70 0 140 90 70 210 0 90Z" fill="#ffb347" />
          <path d="M70 0v210L0 90Z" fill="#ff8c42" />
          <path d="M70 0 105 90 70 210 35 90Z" fill="#ffd08a" />
          <path d="M0 90h140" stroke="#fff4e0" strokeWidth="3" />
        </svg>
        {MOTES.map((m) => (
          <span
            key={m.left}
            className={`animate-mote absolute ${m.size} ${m.color}`}
            style={{ left: m.left, top: m.top, animationDelay: m.delay }}
          />
        ))}
      </div>
    </section>
  );
}
