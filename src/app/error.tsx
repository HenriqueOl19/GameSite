"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center py-24 text-center">
      <p className="font-pixel text-sm text-cyan-300">Erro de conexão</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white">Não foi possível carregar agora.</h1>
      <p className="mt-2 text-zinc-400">O serviço de dados dos jogos não respondeu. Tente de novo em alguns minutos.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 bg-brand-gradient pixel-corners px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
      >
        Tentar de novo
      </button>
    </div>
  );
}
