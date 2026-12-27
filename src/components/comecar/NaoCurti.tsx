"use client";

import { useState } from "react";
import { avoidStyleAction, keepStyleAction, rejectGameAction } from "@/lib/browser/gosto";
import { getStyle } from "@/lib/catalog/styles";
import type { GameSummary } from "@/lib/catalog/types";
import { REJECTS_TO_ASK } from "@/lib/perfil/gosto";

/** Botão "Não curti" embaixo de um card de sugestão. */
export function NaoCurtiButton({ game, onClick }: { game: GameSummary; onClick: (game: GameSummary) => void }) {
  return (
    <button
      type="button"
      aria-label={`Não curti ${game.name}`}
      onClick={() => onClick(game)}
      className="mt-1 text-xs font-semibold text-zinc-500 hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-cyan-300"
    >
      ✕ Não curti
    </button>
  );
}

function StylePrompt({ slug, onDone }: { slug: string; onDone: () => void }) {
  const name = getStyle(slug)?.name ?? slug;
  return (
    <div role="status" className="mb-4 flex flex-wrap items-center gap-3 panel px-4 py-3">
      <p className="text-sm text-zinc-200">
        Você já marcou {REJECTS_TO_ASK} jogos de {name} como “não curti”. Quer ver menos {name}?
      </p>
      <button
        type="button"
        onClick={() => {
          avoidStyleAction(slug);
          onDone();
        }}
        className="pixel-corners border border-rose-400/60 bg-rose-500/15 px-3 py-1 text-sm font-semibold text-white hover:bg-rose-500/25"
      >
        Dispensar {name}
      </button>
      <button
        type="button"
        onClick={() => {
          keepStyleAction(slug);
          onDone();
        }}
        className="text-sm text-zinc-400 hover:text-white"
      >
        Continuar vendo
      </button>
    </div>
  );
}

/** "Não curti" com a pergunta do estilo quando a pessoa já dispensou vários jogos dele. */
export function useNaoCurti() {
  const [ask, setAsk] = useState<string | null>(null);
  const dismiss = (game: GameSummary) => {
    const style = rejectGameAction(game);
    if (style) setAsk(style);
  };
  const prompt = ask ? <StylePrompt slug={ask} onDone={() => setAsk(null)} /> : null;
  return { dismiss, prompt };
}
