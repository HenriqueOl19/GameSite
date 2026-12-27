"use client";

import { useEffect, useRef, useState } from "react";
import type { ListItem } from "@/lib/browser/lista";
import { encodeListLink } from "@/lib/catalog/listaLink";

/** Gera o link da lista e abre o menu de compartilhar do celular ou copia o link. */
export function ShareListButton({ items }: { items: ListItem[] }) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function share() {
    const url = `${location.origin}/lista?l=${encodeListLink(items.map((i) => ({ slug: i.slug, status: i.status })))}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: "Minha lista de jogos", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMessage("Link copiado!");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setMessage(""), 2500);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) setMessage("Não foi possível compartilhar.");
    }
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={share}
        className="flex items-center gap-2 pixel-corners border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
        </svg>
        Compartilhar lista
      </button>
      <p role="status" className="text-sm text-emerald-300">
        {message}
      </p>
    </div>
  );
}
