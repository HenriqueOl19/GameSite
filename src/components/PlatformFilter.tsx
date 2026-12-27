"use client";

import Link from "next/link";
import { PLATFORM_FAMILIES, PLATFORM_LABEL, platformSlug } from "@/lib/catalog/platforms";
import type { PlatformFamily } from "@/lib/catalog/types";
import { useMyPlatforms } from "@/lib/browser/plataformas";
import { PlatformIcon } from "./PlatformIcon";

const chip = (active: boolean) =>
  `flex shrink-0 items-center gap-2 pixel-corners border px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${
    active
      ? "border-violet-400/70 bg-violet-500/20 text-white shadow-[0_0_16px_rgb(255_111_145/0.25)]"
      : "border-white/10 bg-white/5 text-zinc-300 hover:border-white/25 hover:text-white"
  }`;

/**
 * Fileira de filtros: Todas + as 5 plataformas, com os consoles da pessoa primeiro.
 * A escolha fica na URL (?plataforma=...); `extraQuery` mantém outros filtros.
 */
export function PlatformFilter({ basePath, active, extraQuery = "" }: { basePath: string; active: PlatformFamily | null; extraQuery?: string }) {
  const mine = useMyPlatforms() ?? [];
  const ordered = [...PLATFORM_FAMILIES.filter((f) => mine.includes(f)), ...PLATFORM_FAMILIES.filter((f) => !mine.includes(f))];
  const href = (plataforma?: string) => {
    const q = [plataforma ? `plataforma=${plataforma}` : "", extraQuery].filter(Boolean).join("&");
    return q ? `${basePath}?${q}` : basePath;
  };
  return (
    <nav aria-label="Filtrar por plataforma" className="mt-6">
      <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <li>
          <Link href={href()} aria-current={active === null ? "page" : undefined} className={chip(active === null)}>
            Todas
          </Link>
        </li>
        {ordered.map((family) => (
          <li key={family}>
            <Link
              href={href(platformSlug(family))}
              aria-current={active === family ? "page" : undefined}
              className={chip(active === family)}
            >
              <PlatformIcon family={family} className="h-4 w-4" />
              {PLATFORM_LABEL[family]}
              {mine.includes(family) && (
                <>
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span className="sr-only"> (seu console)</span>
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
