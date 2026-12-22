"use client";

import { useEffect } from "react";
import { recordView } from "@/lib/browser/vistos";
import type { GameSummary } from "@/lib/catalog/types";

/** Registra a visita à página do jogo em "Vistos recentemente" (sem tela). */
export function RecordView({ game }: { game: GameSummary }) {
  useEffect(() => {
    recordView(game);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.slug]);
  return null;
}
