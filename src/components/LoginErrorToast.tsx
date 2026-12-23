"use client";

import { useEffect } from "react";
import { clearLoginError, useLoginError } from "@/lib/browser/loginErro";

const HIDE_AFTER_MS = 8000;

/** Aviso no canto da tela quando "Entrar com …" falha. Some sozinho em 8 s. */
export function LoginErrorToast() {
  const message = useLoginError();

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(clearLoginError, HIDE_AFTER_MS);
    return () => clearTimeout(t);
  }, [message]);

  if (!message) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-start gap-3 rounded-xl border border-red-400/40 bg-zinc-900/95 px-4 py-3 text-sm text-zinc-100 shadow-lg backdrop-blur"
    >
      <p className="flex-1">{message}</p>
      <button
        type="button"
        aria-label="Fechar aviso"
        onClick={clearLoginError}
        className="-m-1 rounded p-1 text-zinc-400 hover:text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
      >
        ✕
      </button>
    </div>
  );
}
