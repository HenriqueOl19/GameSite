import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <h1 className="font-display text-3xl font-bold text-white">Página não encontrada</h1>
      <p className="mt-2 text-zinc-400">O jogo ou estilo que você procurou não existe aqui.</p>
      <Link href="/" className="mt-6 bg-brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400">
        Voltar para o início
      </Link>
    </div>
  );
}
