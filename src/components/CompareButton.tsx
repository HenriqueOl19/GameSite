"use client";

import { toggleCompare, useCompare, type CompareItem } from "@/lib/browser/comparar";
import { ScaleIcon } from "./icons";

export const ROUND_ACTION =
  "flex h-8 w-8 items-center justify-center rounded-full border shadow-lg shadow-black/40 backdrop-blur transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";
export const PILL_ACTION =
  "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

/** Liga/desliga o jogo na seleção para comparar. No servidor sai sempre como "não escolhido". */
export function CompareButton({ game, variant }: { game: CompareItem; variant: "pill" | "icon" }) {
  const items = useCompare();
  const chosen = items?.some((i) => i.slug === game.slug) ?? false;
  const tone = chosen
    ? "border-cyan-300/70 bg-cyan-500/25 text-cyan-100"
    : "border-white/15 bg-zinc-950/70 text-zinc-100 hover:border-cyan-300/60 hover:bg-cyan-500/15";
  const onClick = () => toggleCompare({ id: game.id, slug: game.slug, name: game.name, coverUrl: game.coverUrl });

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={chosen}
        aria-label={chosen ? `Tirar ${game.name} da comparação` : `Comparar ${game.name}`}
        data-active={chosen || undefined}
        className={`${ROUND_ACTION} ${tone}`}
      >
        <ScaleIcon />
      </button>
    );
  }
  return (
    <button type="button" onClick={onClick} aria-pressed={chosen} className={`${PILL_ACTION} ${tone}`}>
      <ScaleIcon className="h-4 w-4 text-cyan-300" />
      Comparar
    </button>
  );
}
