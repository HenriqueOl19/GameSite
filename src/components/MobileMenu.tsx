"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ListCountBadge } from "./ListCountBadge";
import { NAV_LINKS, POPULAR_STYLES } from "./navLinks";

/** Menu do celular: o botão ☰ abre um painel lateral com as páginas e os estilos populares. */
export function MobileMenu() {
  const pathname = usePathname();
  // Aberto só na página em que foi aberto: voltar/avançar no navegador fecha e destrava a rolagem.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);
  const button = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenOn(null);
        button.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const linkClass = (active: boolean) =>
    `block rounded-lg px-3 py-2.5 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 ${
      active ? "bg-violet-500/15 text-white" : "text-zinc-200 hover:bg-white/5"
    }`;

  return (
    <div className="md:hidden">
      <button
        ref={button}
        type="button"
        aria-label="Abrir menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 bg-white/5 text-zinc-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {/* O painel vai direto para o body: dentro do cabeçalho (que tem backdrop-blur),
          "fixed" ficaria preso ao tamanho da barra em vez de cobrir a tela. */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-50">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-black/70"
              onClick={close}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className="absolute inset-y-0 right-0 flex w-[min(20rem,85vw)] flex-col overflow-y-auto border-l border-white/10 bg-zinc-950 p-4 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="font-display text-lg font-bold text-white">
                  Menu
                </span>
                <button
                  ref={closeButton}
                  type="button"
                  aria-label="Fechar menu"
                  onClick={close}
                  className="grid h-9 w-9 place-items-center rounded-lg text-zinc-300 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-cyan-300"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                  >
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
              <nav aria-label="Principal (celular)">
                <ul className="space-y-1">
                  {NAV_LINKS.map(({ href, label }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={close}
                        aria-current={pathname === href ? "page" : undefined}
                        className={linkClass(pathname === href)}
                      >
                        {label}
                        {href === "/minha-lista" && <ListCountBadge />}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      href="/estilos"
                      onClick={close}
                      aria-current={
                        pathname === "/estilos" ? "page" : undefined
                      }
                      className={linkClass(pathname === "/estilos")}
                    >
                      Todos os estilos
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/conta"
                      onClick={close}
                      aria-current={pathname === "/conta" ? "page" : undefined}
                      className={linkClass(pathname === "/conta")}
                    >
                      Minha conta
                    </Link>
                  </li>
                </ul>
                <p className="mb-2 mt-6 px-3 text-xs font-bold uppercase tracking-wider text-cyan-300">
                  Estilos populares
                </p>
                <ul className="flex flex-wrap gap-2 px-3">
                  {POPULAR_STYLES.map((s) => (
                    <li key={s.slug}>
                      <Link
                        href={`/estilo/${s.slug}`}
                        onClick={close}
                        className="block rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-zinc-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
                      >
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
