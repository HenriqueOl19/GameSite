"use client";

import { useEffect, useRef, useState } from "react";

/** Compartilha a página pelo menu do sistema (celular) ou, se não houver, copia o link. */
export function ShareButton({ title, label = "Compartilhar" }: { title: string; label?: string }) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function share() {
    const url = location.href;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMessage("Link copiado!");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setMessage(""), 2000);
    } catch (err) {
      // Cancelar o menu de compartilhar não é erro. Outras falhas também não devem quebrar a página.
      if (!(err instanceof DOMException && err.name === "AbortError")) setMessage("Não foi possível compartilhar.");
    }
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={share}
        className="pixel-corners flex items-center gap-2 border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
        </svg>
        {label}
      </button>
      <p role="status" className="text-sm text-emerald-300">
        {message}
      </p>
    </div>
  );
}
