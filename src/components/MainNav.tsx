"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type Ref } from "react";
import { STYLES } from "@/lib/catalog/styles";
import type { StyleSource } from "@/lib/catalog/types";
import { WishlistDealBadge } from "./WishlistDeals";
import { isStylesPath, NAV_GROUPS, POPULAR_STYLES, type NavGroup } from "./navLinks";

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
  `group/item relative rounded-md py-2 pl-6 pr-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 ${
    active ? "text-white" : "text-zinc-300 hover:text-white"
  }`;

/** Cursor ▶ de menu de jogo: pisca fixo no item da página atual; nos outros, aparece sob o mouse, no foco ou aberto. */
function MenuCursor({ active, open = false }: { active: boolean; open?: boolean }) {
  const state = active
    ? "animate-cursor"
    : open
      ? "opacity-100"
      : "opacity-0 group-hover/item:opacity-100 group-hover/item:animate-cursor group-focus-visible/item:opacity-100";
  return (
    <span
      data-cursor
      aria-hidden="true"
      className={`font-pixel absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-cyan-400 before:content-['▶'] ${state}`}
    />
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} fill="none">
      <path d="M5.5 7.5 10 12l4.5-4.5" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MenuButton({ label, open, active, controls, onClick, buttonRef }: { label: string; open: boolean; active: boolean; controls: string; onClick: () => void; buttonRef: Ref<HTMLButtonElement> }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      data-active={active ? "true" : undefined}
      onClick={onClick}
      className={`${itemClass(active || open)} flex items-center gap-1`}
    >
      {label}
      <Chevron open={open} />
      <MenuCursor active={active} open={open} />
    </button>
  );
}

/** Painel de um grupo: cada página com ícone, nome e uma frase do que é. */
function GroupPanel({ group, id, open, pathname, onNavigate }: { group: NavGroup; id: string; open: boolean; pathname: string; onNavigate: () => void }) {
  return (
    <div
      id={id}
      hidden={!open}
      className="absolute left-0 top-full z-40 mt-3 w-[min(30rem,calc(100vw-2rem))] border-[3px] border-cyan-400 bg-zinc-900 p-2 shadow-[6px_6px_0_rgb(0_0_0/0.5)]"
    >
      <ul className={`grid gap-1 ${group.items.length > 2 ? "sm:grid-cols-2" : ""}`}>
        {group.items.map((item) => {
          const active = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`group relative flex items-start gap-3 p-3 pl-7 transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-cyan-300 ${active ? "bg-zinc-800" : ""}`}
              >
                <span aria-hidden="true" className={`font-pixel absolute left-2 top-5 text-[10px] text-cyan-400 ${active ? "" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}>
                  ▶
                </span>
                <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-zinc-900 text-cyan-200 transition-colors group-hover:border-violet-400/50">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <path d={item.icon} />
                  </svg>
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-white">{item.label}</span>
                  <span className="block text-xs text-zinc-400">{item.description}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Menu do computador: Descobrir, Estilos e Comunidade (painéis) e Minha lista. O logo leva ao Início. */
export function MainNav() {
  const pathname = usePathname();
  // Um painel aberto por vez, e só na página em que foi aberto: trocar de página (link, voltar) fecha.
  const [openState, setOpenState] = useState<{ id: string; path: string } | null>(null);
  const openId = openState?.path === pathname ? openState.id : null;
  const toggle = (id: string) => setOpenState(openId === id ? null : { id, path: pathname });
  const close = () => setOpenState(null);
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const baseId = useId();
  const panelId = `${baseId}-estilos`;

  useEffect(() => {
    if (!openId) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      const button = buttons.current[openId!];
      setOpenState(null);
      button?.focus();
    }
    function onPointer(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpenState(null);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [openId]);

  const stylesActive = isStylesPath(pathname);
  const open = openId === "estilos";
  const linkClass =
    "block rounded px-2 py-1 text-sm text-zinc-300 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300";
  const group = (g: NavGroup) => (
    <div key={g.id} className="relative">
      <MenuButton
        label={g.label}
        open={openId === g.id}
        active={g.items.some((i) => i.href === pathname)}
        controls={`${baseId}-${g.id}`}
        onClick={() => toggle(g.id)}
        buttonRef={(el) => {
          buttons.current[g.id] = el;
        }}
      />
      <GroupPanel group={g} id={`${baseId}-${g.id}`} open={openId === g.id} pathname={pathname} onNavigate={close} />
    </div>
  );
  const myListActive = pathname === "/minha-lista" || pathname.startsWith("/minha-lista/");

  return (
    <nav aria-label="Principal" className="hidden md:block">
      <div ref={root} className="relative flex items-center gap-1">
        {group(NAV_GROUPS[0])}
        <div>
          <MenuButton
            label="Estilos"
            open={open}
            active={stylesActive}
            controls={panelId}
            onClick={() => toggle("estilos")}
            buttonRef={(el) => {
              buttons.current.estilos = el;
            }}
          />
          <div
            id={panelId}
            hidden={!open}
            className="absolute left-0 top-full z-40 mt-3 w-[min(56rem,calc(100vw-2rem))] border-[3px] border-cyan-400 bg-zinc-900 p-5 shadow-[6px_6px_0_rgb(0_0_0/0.5)]"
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
                    className="block pixel-corners border border-white/10 bg-white/5 px-3 py-1 text-sm font-medium text-zinc-200 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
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
        {NAV_GROUPS.slice(1).map(group)}
        <Link
          href="/minha-lista"
          onClick={close}
          aria-current={pathname === "/minha-lista" ? "page" : undefined}
          className={itemClass(myListActive)}
        >
          Minha lista
          <WishlistDealBadge />
          <MenuCursor active={myListActive} />
        </Link>
      </div>
    </nav>
  );
}
