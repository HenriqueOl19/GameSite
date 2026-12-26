"use client";

import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import type { PlatformFamily } from "@/lib/catalog/types";
import { useMyPlatforms } from "@/lib/browser/plataformas";
import { PlatformIcon } from "./PlatformIcon";

/** Ícones das plataformas do card: os consoles que a pessoa tem vêm primeiro e em destaque. */
export function CardPlatforms({ families }: { families: PlatformFamily[] }) {
  const mine = useMyPlatforms() ?? [];
  const owned = families.filter((f) => mine.includes(f));
  const ordered = [...owned, ...families.filter((f) => !mine.includes(f))];
  const all = families.map((f) => PLATFORM_LABEL[f]).join(", ");
  return (
    <p className={`mt-1 flex items-center gap-1.5 ${mine.length > 0 ? "text-zinc-500" : "text-zinc-400"}`}>
      <span className="sr-only">
        Disponível em: {all}
        {owned.length > 0 ? ` (você tem ${owned.map((f) => PLATFORM_LABEL[f]).join(", ")})` : ""}
      </span>
      {ordered.map((f) => {
        const isMine = owned.includes(f);
        return (
          <span
            key={f}
            data-platform={f}
            data-mine={isMine ? "true" : undefined}
            className={isMine ? "rounded bg-emerald-400/15 p-0.5 text-emerald-300 ring-1 ring-emerald-400/40" : ""}
          >
            <PlatformIcon family={f} className="h-3.5 w-3.5" />
          </span>
        );
      })}
    </p>
  );
}
