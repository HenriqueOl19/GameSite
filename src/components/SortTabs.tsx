import Link from "next/link";
import type { StyleSort } from "@/lib/catalog/catalog";

const TABS: { value: StyleSort; label: string }[] = [
  { value: "em-alta", label: "Em alta agora" },
  { value: "melhores", label: "Mais bem avaliados" },
  { value: "lancamentos", label: "Lançamentos" },
];

/** `query`: filtros que continuam valendo ao trocar a ordem (sem "?"). */
export function SortTabs({ basePath, active, query = "" }: { basePath: string; active: StyleSort; query?: string }) {
  return (
    <nav aria-label="Ordenar" className="mt-5 flex flex-wrap gap-2">
      {TABS.map((tab) => {
        const isActive = tab.value === active;
        return (
          <Link
            key={tab.value}
            href={`${basePath}?ordem=${tab.value}${query ? `&${query}` : ""}`}
            aria-current={isActive ? "page" : undefined}
            className={
              isActive
                ? "bg-brand-gradient rounded-full px-4 py-1.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-violet-900/30"
                : "rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-300 transition hover:bg-white/10 hover:text-white"
            }
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
