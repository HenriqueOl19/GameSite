"use client";

import { allowedStatuses } from "@/lib/catalog/lancamento";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { isWant, LIST_STATUS_LABEL, MENU_STATUSES, removeFromList, saveToList, saveWant, useListItem, type ListStatus } from "@/lib/browser/lista";
import { announceSaved } from "@/lib/browser/salvoAviso";
import type { GameSummary } from "@/lib/catalog/types";
import { PILL_ACTION } from "./CompareButton";
import { CheckIcon, HeartIcon } from "./icons";
import { PurchaseToggle } from "./PurchaseToggle";


/**
 * Abre um menu com as situações e, se salvo, "Remover da lista".
 * `compact`: só o coração (cabeçalho da tabela de comparação), com o nome do jogo no rótulo.
 */
export function SaveToListButton({ game, compact = false }: { game: GameSummary; compact?: boolean }) {
  const item = useListItem(game.slug);
  // Antes do lançamento: só Quero jogar.
  const allowed = allowedStatuses(game);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(i + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(i - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const choose = (status: ListStatus) => {
    // "Quero jogar" decide sozinho entre vitrine (jogo novo) e estante (já era seu).
    if (status === "quero") saveWant(game);
    else saveToList(game, status);
    announceSaved(game.name, status);
    close();
  };

  const saved = item ? item.status : null;
  // No menu, estante e vitrine são o mesmo "Quero jogar".
  const menuSaved: ListStatus | null = saved && isWant(saved) ? "quero" : saved;
  const menuItem = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-zinc-100 hover:bg-white/10 focus:bg-white/10 focus:outline-none";

  return (
    <>
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={compact ? (saved ? `${game.name}: ${LIST_STATUS_LABEL[saved]} (mudar na lista)` : `Salvar ${game.name} na lista`) : undefined}
        onClick={() => setOpen((o) => !o)}
        className={`${compact ? "flex h-8 w-8 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300" : PILL_ACTION} ${saved ? "border-rose-300/60 bg-rose-500/20 text-rose-50" : "border-white/15 bg-white/5 text-zinc-100 hover:border-rose-300/60 hover:bg-rose-500/10"}`}
      >
        {compact ? (
          <HeartIcon filled={!!saved} className="h-4 w-4 text-rose-300" />
        ) : (
          <>
            {saved ? <CheckIcon className="h-4 w-4 text-rose-200" /> : <HeartIcon className="h-4 w-4 text-rose-300" />}
            {saved ? LIST_STATUS_LABEL[saved] : "Salvar na lista"}
          </>
        )}
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Situação na lista"
          onKeyDown={onMenuKey}
          className="absolute left-0 top-full z-30 mt-2 w-48 rounded-xl border border-white/10 bg-zinc-900 p-1.5 shadow-2xl shadow-black/60"
        >
          {MENU_STATUSES.filter((s) => allowed.includes(s)).map((s) => (
            <button key={s} type="button" role="menuitemradio" aria-checked={menuSaved === s} tabIndex={-1} onClick={() => choose(s)} className={menuItem}>
              <span className="w-4">{menuSaved === s && <CheckIcon className="h-4 w-4 text-rose-300" />}</span>
              {LIST_STATUS_LABEL[s]}
            </button>
          ))}
          {saved && (
            <>
              <div role="separator" className="my-1 h-px bg-white/10" />
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  removeFromList(game.slug);
                  close();
                }}
                className={`${menuItem} text-rose-300`}
              >
                <span className="w-4" />
                Remover da lista
              </button>
            </>
          )}
        </div>
      )}
    </div>
    {/* Comprado ou não, ao lado do botão (fora do comparador). */}
    {!compact && <PurchaseToggle game={game} variant="pill" />}
    </>
  );
}
