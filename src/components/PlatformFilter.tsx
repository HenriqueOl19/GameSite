import Link from "next/link";
import { PLATFORM_FAMILIES, PLATFORM_LABEL, platformSlug } from "@/lib/catalog/platforms";
import type { PlatformFamily } from "@/lib/catalog/types";
import { PlatformIcon } from "./PlatformIcon";

const chip = (active: boolean) =>
  `flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${
    active
      ? "border-violet-400/70 bg-violet-500/20 text-white shadow-[0_0_16px_rgb(139_92_246/0.25)]"
      : "border-white/10 bg-white/5 text-zinc-300 hover:border-white/25 hover:text-white"
  }`;

/** Fileira de filtros: Todas + as 5 plataformas. A escolha fica na URL (?plataforma=...). */
export function PlatformFilter({ basePath, active }: { basePath: string; active: PlatformFamily | null }) {
  return (
    <nav aria-label="Filtrar por plataforma" className="mt-6">
      <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <li>
          <Link href={basePath} aria-current={active === null ? "page" : undefined} className={chip(active === null)}>
            Todas
          </Link>
        </li>
        {PLATFORM_FAMILIES.map((family) => (
          <li key={family}>
            <Link
              href={`${basePath}?plataforma=${platformSlug(family)}`}
              aria-current={active === family ? "page" : undefined}
              className={chip(active === family)}
            >
              <PlatformIcon family={family} className="h-4 w-4" />
              {PLATFORM_LABEL[family]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
