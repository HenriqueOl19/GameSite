"use client";

import { PLATFORM_FAMILIES, PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { toggleMyPlatform, useMyPlatforms } from "@/lib/browser/plataformas";
import { PlatformIcon } from "../PlatformIcon";

const chip = (on: boolean) =>
  `flex items-center gap-2 pixel-corners border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${
    on ? "border-emerald-400/70 bg-emerald-400/15 text-white" : "border-white/15 bg-white/5 text-zinc-300 hover:border-white/30 hover:text-white"
  }`;

/** Botões para marcar os consoles que a pessoa tem. */
export function MyPlatformsPicker({ onToggle }: { onToggle?: () => void }) {
  const mine = useMyPlatforms() ?? [];
  return (
    <ul className="flex flex-wrap gap-2">
      {PLATFORM_FAMILIES.map((family) => {
        const on = mine.includes(family);
        return (
          <li key={family}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => {
                toggleMyPlatform(family);
                onToggle?.();
              }}
              className={chip(on)}
            >
              <PlatformIcon family={family} className="h-4 w-4" />
              {PLATFORM_LABEL[family]}
              {on && <span aria-hidden="true">✓</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
