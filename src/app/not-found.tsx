import Link from "next/link";
import { SaveCrystal } from "@/components/SaveCrystal";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <SaveCrystal className="animate-crystal h-20 w-16 opacity-60 grayscale-[0.6] drop-shadow-[0_0_16px_rgb(255_179_71/0.35)]" />
      <p className="font-pixel mt-6 text-sm text-cyan-300">Erro 404</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Essa fase não existe</h1>
      <p className="mt-3 max-w-md text-zinc-300">O jogo ou estilo que você procurou não está aqui. Volte ao último ponto de save ou procure de novo.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="bg-brand-gradient pixel-corners px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          Voltar ao início
        </Link>
        <Link
          href="/busca"
          className="pixel-corners bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          Buscar um jogo
        </Link>
      </div>
    </div>
  );
}
