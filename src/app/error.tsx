"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center py-24 text-center">
      <h1 className="text-2xl font-bold text-white">Não foi possível carregar agora.</h1>
      <p className="mt-2 text-zinc-400">O serviço de dados dos jogos não respondeu. Tente de novo em alguns minutos.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
      >
        Tentar de novo
      </button>
    </div>
  );
}
