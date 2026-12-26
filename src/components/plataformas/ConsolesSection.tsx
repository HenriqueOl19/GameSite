"use client";

import { MyPlatformsPicker } from "./MyPlatformsPicker";

/** "Meus consoles" na página da conta. */
export function ConsolesSection() {
  return (
    <section aria-labelledby="conta-consoles" className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <h2 id="conta-consoles" className="font-display text-lg font-bold text-white">
        Meus consoles
      </h2>
      <p className="mt-1 text-sm text-zinc-400">
        Marque o que você tem. Os jogos que saem neles ganham destaque, e a página inicial mostra o que está em alta nos seus consoles.
      </p>
      <div className="mt-4">
        <MyPlatformsPicker />
      </div>
    </section>
  );
}
