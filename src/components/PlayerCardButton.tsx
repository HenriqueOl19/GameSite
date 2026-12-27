"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ListItem } from "@/lib/browser/lista";
import { cardQuery } from "@/lib/cartao";

const FILE_NAME = "meu-save-savepoint.png";
const BTN =
  "flex items-center gap-2 pixel-corners border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";
const MAIN =
  "bg-brand-gradient pixel-corners px-5 py-2.5 text-sm font-bold text-zinc-950 hover:brightness-110 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

/** O aparelho compartilha arquivos de imagem pelo menu do sistema (celulares, em geral)? */
function canShareFiles(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function" || typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare({ files: [new File([""], FILE_NAME, { type: "image/png" })] });
  } catch {
    return false;
  }
}

/** "Meu cartão": abre a prévia do cartão de jogador para compartilhar ou baixar. */
export function PlayerCardButton({ items }: { items: ListItem[] }) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState("");
  const [shareFiles, setShareFiles] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const src = `/api/og/cartao?${cardQuery(items)}`;

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    setLoaded(false);
    setError("");
    opener.current?.focus();
  }

  async function share() {
    setSharing(true);
    setError("");
    try {
      const blob = await (await fetch(src)).blob();
      await navigator.share({ files: [new File([blob], FILE_NAME, { type: "image/png" })], title: "Meu save no SavePoint" });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) setError("Não deu para compartilhar. Baixe a imagem e poste por lá.");
    } finally {
      setSharing(false);
    }
  }

  return (
    <>
      <button
        ref={opener}
        type="button"
        onClick={() => {
          setShareFiles(canShareFiles());
          setOpen(true);
        }}
        className={BTN}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="3" width="16" height="18" rx="1" />
          <path d="M8 8h8M8 12h5M8 16h3" />
        </svg>
        Meu cartão
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6" onClick={(e) => e.target === e.currentTarget && close()}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={(e) => e.key === "Escape" && close()}
            className="flex max-h-[94vh] w-full max-w-md flex-col border-2 border-zinc-800 bg-zinc-950 shadow-[6px_6px_0_0_#0d1230]"
          >
            <div className="flex items-start justify-between gap-4 border-b-2 border-zinc-800 p-4">
              <div>
                <h2 id={titleId} className="font-menu text-xl font-semibold text-white">
                  Seu cartão de jogador
                </h2>
                <p className="mt-1 text-sm text-zinc-400">Para postar no Instagram, no WhatsApp ou onde quiser.</p>
              </div>
              <button ref={closeRef} type="button" onClick={close} aria-label="Fechar" className="p-2 text-zinc-400 hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto p-4">
              <div className="relative mx-auto aspect-[4/5] max-h-[60vh] bg-zinc-900">
                {!loaded && <span aria-hidden="true" className="absolute inset-0 animate-pulse bg-zinc-800/60 motion-reduce:animate-none" />}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="Prévia do seu cartão de jogador" onLoad={() => setLoaded(true)} className="relative h-full w-full object-contain" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t-2 border-zinc-800 p-4">
              {shareFiles && (
                <button type="button" onClick={share} disabled={sharing} className={MAIN}>
                  {sharing ? "Preparando…" : "Compartilhar imagem"}
                </button>
              )}
              <a href={src} download={FILE_NAME} className={shareFiles ? BTN : MAIN}>
                Baixar imagem
              </a>
              <p role="status" className="w-full text-sm text-rose-300 empty:hidden">
                {error}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
