"use client";

import { isWant, setPurchased, useListItem } from "@/lib/browser/lista";
import type { GameSummary } from "@/lib/catalog/types";
import { PILL_ACTION, ROUND_ACTION } from "./CompareButton";
import { CartridgeIcon, PriceTagIcon } from "./icons";

/**
 * Comprado ou não, para jogos no Quero jogar: etiqueta de preço (falta comprar, na vitrine)
 * que vira cartucho (comprado, na estante). Some fora do Quero jogar.
 */
export function PurchaseToggle({ game, variant = "icon" }: { game: GameSummary; variant?: "icon" | "pill" }) {
  const item = useListItem(game.slug);
  if (!item || !isWant(item.status)) return null;
  const owned = item.status === "quero";
  const label = owned ? `${game.name} está na estante: desmarcar compra` : `Marcar ${game.name} como comprado`;
  const toggle = () => setPurchased(game.slug, !owned);

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        title={owned ? "Desmarcar compra" : undefined}
        className={`${PILL_ACTION} ${owned ? "border-emerald-300/60 bg-emerald-500/15 text-emerald-50 hover:bg-emerald-500/25" : "border-amber-300/60 bg-amber-400/10 text-amber-50 hover:bg-amber-400/20"}`}
      >
        {owned ? <CartridgeIcon filled className="h-4 w-4 text-emerald-300" /> : <PriceTagIcon className="h-4 w-4 text-amber-300" />}
        {owned ? "Na estante" : "Comprei"}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={owned ? "Na estante (comprado)" : "Falta comprar: marcar como comprado"}
      className={`${ROUND_ACTION} ${owned ? "border-emerald-300/70 bg-emerald-500/30 text-emerald-100" : "border-amber-300/60 bg-zinc-950/70 text-amber-200 hover:bg-amber-400/15"}`}
    >
      {owned ? <CartridgeIcon filled /> : <PriceTagIcon />}
    </button>
  );
}
