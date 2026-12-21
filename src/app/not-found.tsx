import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <h1 className="text-2xl font-bold text-white">Página não encontrada</h1>
      <p className="mt-2 text-zinc-400">O jogo ou estilo que você procurou não existe aqui.</p>
      <Link href="/" className="mt-6 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500">
        Voltar para o início
      </Link>
    </div>
  );
}
