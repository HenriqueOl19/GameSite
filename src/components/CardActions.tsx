"use client";

import { useCompare } from "@/lib/browser/comparar";
import { removeFromList, saveToList, useListItem } from "@/lib/browser/lista";
import { announceSaved } from "@/lib/browser/salvoAviso";
import type { GameSummary } from "@/lib/catalog/types";
import { CompareButton, ROUND_ACTION } from "./CompareButton";
import { HeartIcon } from "./icons";

/**
 * Coração (salvar como "Quero jogar" / remover) e balança (comparar) por cima da capa.
 * Fica ao lado do link do card, nunca dentro dele. Aparecem ao passar o mouse ou focar;
 * ficam sempre visíveis em telas de toque e quando o jogo está salvo ou escolhido.
 */
export function CardActions({
  game,
  className = "left-2 top-2",
  showSave = true,
}: {
  game: GameSummary;
  className?: string;
  showSave?: boolean;
}) {
  const item = useListItem(game.slug);
  const compare = useCompare();
  const saved = !!item;
  const chosen = compare?.some((i) => i.slug === game.slug) ?? false;
  const pinned = (showSave && saved) || chosen;

  return (
    <div
      className={`absolute ${className} z-20 flex flex-col gap-1.5 transition-opacity duration-200 [@media(hover:none)]:opacity-100 ${pinned ? "opacity-100" : "opacity-0 focus-within:opacity-100 group-focus-within/card:opacity-100 group-hover/card:opacity-100"}`}
    >
      {showSave && (
      <button
        type="button"
        onClick={() => {
          if (saved) return removeFromList(game.slug);
          saveToList(game, "quero");
          announceSaved(game.name, "quero");
        }}
        aria-label={saved ? `Remover ${game.name} da lista` : `Salvar ${game.name} na lista`}
        className={`${ROUND_ACTION} ${saved ? "border-rose-300/70 bg-rose-500/30 text-rose-100" : "border-white/15 bg-zinc-950/70 text-zinc-100 hover:border-rose-300/60 hover:bg-rose-500/15"}`}
      >
        <HeartIcon filled={saved} />
      </button>
      )}
      <CompareButton game={game} variant="icon" />
    </div>
  );
}
