"use client";

import { useState } from "react";
import { dismissPlatformPrompt, platformPromptStore, useMyPlatforms } from "@/lib/browser/plataformas";
import { MyPlatformsPicker } from "./MyPlatformsPicker";

/** Convite da página inicial para marcar os consoles (some depois de "Pronto" ou "Agora não"). */
export function PlatformPrompt() {
  const mine = useMyPlatforms();
  const dismissed = platformPromptStore.useValue();
  const [touched, setTouched] = useState(false);
  if (mine === null || dismissed !== false || (mine.length > 0 && !touched)) return null;

  return (
    <section aria-labelledby="plataformas-convite" className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4">
      <h2 id="plataformas-convite" className="font-display text-lg font-bold text-white">
        Em quais plataformas você joga?
      </h2>
      <p className="mt-1 text-sm text-zinc-400">O site destaca os jogos que saem nos seus consoles e mostra o que está em alta neles.</p>
      <div className="mt-3">
        <MyPlatformsPicker onToggle={() => setTouched(true)} />
      </div>
      <div className="mt-3 flex gap-4 text-sm">
        {mine.length > 0 && (
          <button type="button" onClick={dismissPlatformPrompt} className="font-semibold text-cyan-200 hover:text-white">
            Pronto
          </button>
        )}
        <button type="button" onClick={dismissPlatformPrompt} className="text-zinc-400 hover:text-white">
          Agora não
        </button>
      </div>
    </section>
  );
}
