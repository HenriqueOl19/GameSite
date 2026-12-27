"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LIST_STATUS_LABEL } from "@/lib/browser/lista";
import { clearSavedNotice, useSavedNotice } from "@/lib/browser/salvoAviso";
import { SaveCrystal } from "./SaveCrystal";

const HIDE_AFTER_MS = 3200;

/** "Jogo salvo", como num ponto de save: aparece no canto quando a pessoa salva um jogo. */
export function SaveToast() {
  const notice = useSavedNotice();

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(clearSavedNotice, HIDE_AFTER_MS);
    return () => clearTimeout(t);
  }, [notice]);

  // A região fica sempre na página (vazia quando não há aviso) para o leitor de tela anunciar.
  return (
    <div role="status" className="pointer-events-none fixed right-4 top-20 z-50 w-80 max-w-[calc(100vw-2rem)]">
      {notice && (
        <div
          key={notice.id}
          className="animate-save-in pixel-corners pointer-events-auto flex items-center gap-3 border-2 border-cyan-400/70 bg-zinc-900 px-3 py-2.5 shadow-lg shadow-black/40"
        >
          <SaveCrystal className="animate-save-gem h-8 w-7 shrink-0 drop-shadow-[0_0_8px_rgb(255_179_71/0.6)]" />
          <p className="min-w-0 flex-1">
            <span className="font-pixel block text-xs text-cyan-300">Jogo salvo</span>
            <span className="block truncate text-sm font-semibold text-white">
              {notice.name} em {LIST_STATUS_LABEL[notice.status]}
            </span>
          </p>
          <Link href="/minha-lista" className="shrink-0 text-xs font-bold text-cyan-200 underline hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
            Ver lista
          </Link>
        </div>
      )}
    </div>
  );
}
