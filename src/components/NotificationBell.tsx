"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { markNoticesRead, useNotices } from "@/lib/browser/avisos";
import { BellIcon } from "./icons";
import { NoticeList } from "./NoticeList";

/** Quantos avisos aparecem no painel; o resto fica em /avisos. */
const PANEL_ITEMS = 8;

/** Sininho do cabeçalho (só com a conta conectada): não lidos, painel com os últimos avisos e link para /avisos. */
export function NotificationBell() {
  const { signedIn, status, items, unread } = useNotices();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!signedIn) return null;
  const label = unread > 0 ? `Avisos, ${unread} não ${unread === 1 ? "lido" : "lidos"}` : "Avisos";
  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="relative grid h-9 w-9 place-items-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
      >
        <BellIcon />
        {unread > 0 && (
          <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 min-w-[1.15rem] rounded-full bg-rose-500 px-1 text-center text-[0.68rem] font-bold leading-[1.15rem] text-white ring-2 ring-zinc-950">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Avisos"
          className="fixed inset-x-3 top-16 z-40 rounded-xl border border-white/10 bg-zinc-900/95 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between px-3 pb-1 pt-2">
            <h2 className="font-menu text-base font-semibold text-white">Avisos</h2>
            {unread > 0 && (
              <button type="button" onClick={() => void markNoticesRead()} className="rounded text-xs font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
                Marcar como lidos
              </button>
            )}
          </div>
          {status === "error" && items.length === 0 ? (
            <p className="px-3 py-4 text-sm text-zinc-400">Não foi possível carregar os avisos agora.</p>
          ) : items.length === 0 ? (
            <p className="px-3 py-4 text-sm text-zinc-400">
              {status === "idle" ? "Carregando…" : "Nenhum aviso por enquanto. Siga jogos e defina preços-alvo na lista de desejos para receber avisos aqui."}
            </p>
          ) : (
            <div className="max-h-[min(70vh,28rem)] overflow-y-auto">
              <NoticeList items={items.slice(0, PANEL_ITEMS)} onNavigate={() => setOpen(false)} />
            </div>
          )}
          <div className="mt-1 border-t border-white/10 pt-1">
            <Link href="/avisos" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-center text-sm font-semibold text-zinc-200 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-cyan-300">
              Ver todos os avisos
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
