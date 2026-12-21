import Link from "next/link";
import type { StyleSort } from "@/lib/catalog/catalog";

const TABS: { value: StyleSort; label: string }[] = [
  { value: "em-alta", label: "Em alta agora" },
  { value: "melhores", label: "Mais bem avaliados" },
  { value: "lancamentos", label: "Lançamentos" },
];

export function SortTabs({ basePath, active }: { basePath: string; active: StyleSort }) {
  return (
    <nav aria-label="Ordenar" className="mt-5 flex flex-wrap gap-2">
      {TABS.map((tab) => {
        const isActive = tab.value === active;
        return (
          <Link
            key={tab.value}
            href={`${basePath}?ordem=${tab.value}`}
            aria-current={isActive ? "page" : undefined}
            className={
              isActive
                ? "rounded-md bg-violet-500 px-3 py-1.5 text-sm font-medium text-zinc-950"
                : "rounded-md bg-zinc-800 px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-700"
            }
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
