"use client";

import { isUnreleased } from "@/lib/catalog/lancamento";
import { useCompare } from "@/lib/browser/comparar";
import { removeFromList, saveToList, saveWant, useListItem } from "@/lib/browser/lista";
import { announceSaved } from "@/lib/browser/salvoAviso";
import type { GameSummary } from "@/lib/catalog/types";
import { CompareButton, ROUND_ACTION } from "./CompareButton";
import { HeartIcon } from "./icons";
import { PurchaseToggle } from "./PurchaseToggle";

/**
 * Coração (salvar no "Quero jogar" / remover), etiqueta ou cartucho (comprado ou não), troféu (zerei)
 * e balança (comparar) por cima da capa.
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
  const finished = item?.status === "zerei";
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
          saveWant(game);
          announceSaved(game.name, "desejo");
        }}
        aria-label={saved ? `Remover ${game.name} da lista` : `Salvar ${game.name} na lista`}
        className={`${ROUND_ACTION} ${saved ? "border-rose-300/70 bg-rose-500/30 text-rose-100" : "border-white/15 bg-zinc-950/70 text-zinc-100 hover:border-rose-300/60 hover:bg-rose-500/15"}`}
      >
        <HeartIcon filled={saved} />
      </button>
      )}
      {showSave && <PurchaseToggle game={game} />}
      {showSave && !isUnreleased(game) && (
        <button
          type="button"
          onClick={() => {
            // Desmarcar volta para "Jogando": a pessoa jogou, só não terminou.
            const status = finished ? "jogando" : "zerei";
            saveToList(game, status);
            announceSaved(game.name, status);
          }}
          aria-label={finished ? `Desmarcar ${game.name} como zerado` : `Marcar ${game.name} como zerado`}
          title={finished ? "Zerado" : "Marcar como zerado"}
          className={`${ROUND_ACTION} ${finished ? "border-sky-200/80 bg-sky-400/35 text-sky-50" : "border-white/15 bg-zinc-950/70 text-zinc-100 hover:border-sky-200/60 hover:bg-sky-400/15"}`}
        >
          <TrophyIcon filled={finished} />
        </button>
      )}
      <CompareButton game={game} variant="icon" />
    </div>
  );
}

function TrophyIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={filled ? 0 : 1.8} strokeLinejoin="round" aria-hidden="true">
      <path d="M7 3h10v2h3a1 1 0 0 1 1 1v2a5 5 0 0 1-4.4 4.96A5 5 0 0 1 13 15.9V18h3v3H8v-3h3v-2.1a5 5 0 0 1-3.6-2.94A5 5 0 0 1 3 8V6a1 1 0 0 1 1-1h3V3Zm10 4v3.83A3 3 0 0 0 19 8V7h-2ZM5 7v1a3 3 0 0 0 2 2.83V7H5Z" />
    </svg>
  );
}
