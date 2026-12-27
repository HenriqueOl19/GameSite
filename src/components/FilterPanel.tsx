"use client";

import { useState, type ReactNode } from "react";

/** No celular, os filtros ficam recolhidos atrás de um botão "Filtros (n)"; no computador, sempre abertos. */
export function FilterPanel({ active, children }: { active: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 pixel-corners border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:hidden"
      >
        {active > 0 ? `Filtros (${active})` : "Filtros"}
        <span aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>
      <div className={`${open ? "block" : "hidden"} sm:block`}>{children}</div>
    </div>
  );
}
