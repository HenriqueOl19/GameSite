"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { STYLES } from "@/lib/catalog/styles";
import type { StyleSource } from "@/lib/catalog/types";
import { ListCountBadge } from "./ListCountBadge";
import { WishlistDealBadge } from "./WishlistDeals";
import { isStylesPath, NAV_LINKS, POPULAR_STYLES } from "./navLinks";

const COLUMNS: { source: StyleSource; title: string }[] = [
  { source: "genre", title: "Gêneros" },
  { source: "theme", title: "Temas" },
  { source: "keyword", title: "Estilos" },
];

const byName = (source: StyleSource) =>
  STYLES.filter((s) => s.source === source).sort((a, b) =>
    a.name.localeCompare(b.name, "pt-BR"),
  );

const itemClass = (active: boolean) =>
  `relative rounded-md px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 ${
    active ? "text-white" : "text-zinc-300 hover:text-white"
  }`;

function ActiveBar({ show }: { show: boolean }) {
  return show ? (
    <span
      aria-hidden="true"
      className="bg-brand-gradient absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full"
    />
  ) : null;
}

/** Menu do computador: Início, Em alta, Lançamentos, Minha lista e o painel "Estilos". */
export function MainNav() {
  const pathname = usePathname();
  // O painel fica aberto só na página em que foi aberto: trocar de página (link, voltar) o fecha.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean | ((v: boolean) => boolean)) => {
    const next = typeof value === "function" ? value(open) : value;
    setOpenOn(next ? pathname : null);
  };
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }
    function onPointer(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const stylesActive = isStylesPath(pathname);
  const close = () => setOpen(false);
  const linkClass =
    "block rounded px-2 py-1 text-sm text-zinc-300 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300";

  return (
    <nav aria-label="Principal" className="hidden md:block">
      <div className="relative flex items-center gap-1">
        {NAV_LINKS.map(({ href, label }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={close}
              aria-current={active ? "page" : undefined}
              className={itemClass(active)}
            >
              {label}
              {href === "/minha-lista" && (
                <>
                  <ListCountBadge />
                  <WishlistDealBadge />
                </>
              )}
              <ActiveBar show={active} />
            </Link>
          );
        })}
        <div ref={root}>
          <button
            ref={button}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            data-active={stylesActive ? "true" : undefined}
            onClick={() => setOpen((v) => !v)}
            className={`${itemClass(stylesActive || open)} flex items-center gap-1`}
          >
            Estilos
            <svg
              viewBox="0 0 20 20"
              aria-hidden="true"
              className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
              fill="currentColor"
            >
              <path
                d="M5.5 7.5 10 12l4.5-4.5"
                stroke="currentColor"
                strokeWidth={1.8}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <ActiveBar show={stylesActive} />
          </button>

          <div
            id={panelId}
            hidden={!open}
            className="absolute left-0 top-full z-40 mt-3 w-[min(56rem,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-zinc-950/95 p-5 shadow-2xl shadow-black/60 backdrop-blur-xl"
          >
            <p
              id={`${panelId}-pop`}
              className="text-xs font-bold uppercase tracking-wider text-cyan-300"
            >
              Populares
            </p>
            <ul
              aria-labelledby={`${panelId}-pop`}
              className="mt-2 flex flex-wrap gap-2"
            >
              {POPULAR_STYLES.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={`/estilo/${s.slug}`}
                    onClick={close}
                    className="block rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm font-medium text-zinc-200 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
                  >
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-5 grid max-h-[60vh] grid-cols-3 gap-6 overflow-y-auto border-t border-white/10 pt-4">
              {COLUMNS.map(({ source, title }) => (
                <div key={source}>
                  <p
                    id={`${panelId}-${source}`}
                    className="mb-1 text-xs font-bold uppercase tracking-wider text-zinc-400"
                  >
                    {title}
                  </p>
                  <ul aria-labelledby={`${panelId}-${source}`}>
                    {byName(source).map((s) => (
                      <li key={s.slug}>
                        <Link
                          href={`/estilo/${s.slug}`}
                          onClick={close}
                          className={linkClass}
                        >
                          {s.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-white/10 pt-3 text-right">
              <Link
                href="/estilos"
                onClick={close}
                className="text-sm font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                Ver todos os estilos
              </Link>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
