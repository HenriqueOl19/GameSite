"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center py-24 text-center">
      <h1 className="font-display text-3xl font-bold text-white">Não foi possível carregar agora.</h1>
      <p className="mt-2 text-zinc-400">O serviço de dados dos jogos não respondeu. Tente de novo em alguns minutos.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 bg-brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
      >
        Tentar de novo
      </button>
    </div>
  );
}
