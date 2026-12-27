"use client";

import { useState, type ReactNode } from "react";

/** Texto com spoiler: borrado (e escondido do leitor de tela) até a pessoa pedir para ver. */
export function Spoiler({ spoiler, children }: { spoiler: boolean; children: ReactNode }) {
  const [shown, setShown] = useState(false);
  if (!spoiler || shown) return <>{children}</>;
  return (
    <div className="relative mt-3">
      <div aria-hidden="true" className="pointer-events-none select-none blur-md">
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center gap-3">
        <span className="sr-only">Spoiler escondido</span>
        <button
          type="button"
          onClick={() => setShown(true)}
          className="pixel-corners border border-amber-300/50 bg-zinc-950/80 px-4 py-1.5 text-sm font-semibold text-amber-100 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          Mostrar spoiler
        </button>
      </div>
    </div>
  );
}
