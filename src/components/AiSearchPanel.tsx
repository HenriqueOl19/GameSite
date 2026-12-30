import Link from "next/link";
import { Cris } from "@/components/Cris";
import { PEDIDO_MAX } from "@/lib/ia/buscaNatural";

const EXEMPLOS = ["jogo curto e cooperativo pra jogar no Switch", "terror bem avaliado com português", "algo aconchegante pra relaxar no celular"];

/** Busca com IA: a pessoa descreve o jogo e a IA transforma o pedido em filtros. */
export function AiSearchPanel({ pedido, entendi }: { pedido: string; entendi: string | null }) {
  return (
    <section className="mt-6 panel p-5">
      <div className="flex items-start gap-4">
        <Cris className="hidden h-14 w-12 shrink-0 sm:block" />
        <div className="min-w-0 flex-1">
          {entendi ? (
            <>
              <p className="text-sm text-zinc-400">Você pediu</p>
              <p className="font-semibold text-white">{`“${pedido}”`}</p>
              <p className="mt-2 text-sm text-zinc-400">A IA entendeu</p>
              <p className="text-cyan-200">{entendi}</p>
            </>
          ) : (
            <p className="text-zinc-200">
              Descreva o jogo que você quer, do seu jeito. A IA transforma o pedido em filtros.
            </p>
          )}
          <form role="search" aria-label="Busca com IA" action="/busca" className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="pedido-ia" className="sr-only">
              Descreva o jogo que você procura
            </label>
            <input
              id="pedido-ia"
              name="pedido"
              type="text"
              defaultValue={pedido}
              maxLength={PEDIDO_MAX}
              placeholder="Ex.: jogo curto e cooperativo pra jogar no Switch"
              className="min-w-0 flex-1 rounded-md bg-zinc-800 px-3 py-2.5 text-base text-zinc-100 placeholder:text-zinc-500 outline-none ring-1 ring-white/10 focus:ring-violet-400 sm:text-sm"
            />
            <button
              type="submit"
              className="pixel-corners bg-cyan-400 px-5 py-2.5 text-sm font-bold text-zinc-950 hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            >
              Pedir à IA
            </button>
          </form>
          {!entendi && (
            <ul aria-label="Exemplos de pedido" className="mt-3 flex flex-wrap gap-2">
              {EXEMPLOS.map((e) => (
                <li key={e}>
                  <Link
                    href={`/busca?${new URLSearchParams({ pedido: e }).toString()}`}
                    className="block pixel-corners bg-zinc-800 px-3 py-1 text-xs text-zinc-200 hover:bg-violet-500 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-cyan-300"
                  >
                    {e}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-zinc-500">O pedido vai para a IA do Google (Gemini) e vira filtros. Não escreva dados pessoais.</p>
        </div>
      </div>
    </section>
  );
}
