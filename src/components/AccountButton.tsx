"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { signInWith } from "@/lib/browser/authClient";
import { signOutConta, useConta } from "@/lib/browser/conta";
import { PROVIDER_LABEL } from "@/lib/conta/config";
import { Avatar } from "./Avatar";
import { ProviderIcon } from "./ProviderIcon";

const ITEM = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-zinc-100 hover:bg-white/10 focus:bg-white/10 focus:outline-none";

/** "Entrar" (provedores ligados) ou a foto da conta com o menu. Some enquanto carrega e com a conta desligada. */
export function AccountButton() {
  const conta = useConta();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (conta.status === "loading" || conta.status === "off") return null;

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };
  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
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
    } else if (e.key === "Tab") setOpen(false);
  };

  const user = conta.status === "user" ? conta.user : null;
  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={user ? `Sua conta: ${user.name}` : undefined}
        onClick={() => setOpen((o) => !o)}
        className={
          user
            ? "flex rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            : "pixel-corners border border-white/15 bg-white/5 px-4 py-1.5 text-sm font-semibold text-white hover:border-white/30 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300"
        }
      >
        {user ? <Avatar name={user.name} image={user.image} /> : "Entrar"}
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={user ? "Sua conta" : "Entrar"}
          onKeyDown={onMenuKey}
          className="absolute right-0 top-full z-40 mt-2 w-64 rounded-xl border border-white/10 bg-zinc-900/95 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl"
        >
          {user ? (
            <>
              <div className="flex items-center gap-3 px-3 py-2">
                <Avatar name={user.name} image={user.image} size="h-10 w-10" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                  <p className="truncate text-xs text-zinc-400">{user.email}</p>
                </div>
              </div>
              <div className="my-1 h-px bg-white/10" />
              <Link role="menuitem" href="/minha-lista" onClick={() => setOpen(false)} className={ITEM}>
                Minha lista
              </Link>
              {user.handle && (
                <Link role="menuitem" href={`/u/${user.handle}`} onClick={() => setOpen(false)} className={ITEM}>
                  Meu perfil
                </Link>
              )}
              {/* Com perfil, o gosto aparece numa seção do próprio perfil. */}
              {!user.handle && (
                <Link role="menuitem" href="/comecar" onClick={() => setOpen(false)} className={ITEM}>
                  Meu gosto
                </Link>
              )}
              <Link role="menuitem" href="/conta" onClick={() => setOpen(false)} className={ITEM}>
                Minha conta
              </Link>
              <button
                role="menuitem"
                type="button"
                onClick={() => {
                  setOpen(false);
                  void signOutConta();
                }}
                className={ITEM}
              >
                Sair
              </button>
            </>
          ) : (
            <>
              <p className="px-3 pb-1 pt-2 text-xs text-zinc-400">Guarde sua lista em qualquer aparelho.</p>
              {conta.providers.map((p) => (
                <button key={p} role="menuitem" type="button" onClick={() => void signInWith(p)} className={ITEM}>
                  <ProviderIcon provider={p} />
                  Entrar com {PROVIDER_LABEL[p]}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
