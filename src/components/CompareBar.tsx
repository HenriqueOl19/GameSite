"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { clearCompare, MAX_COMPARE, removeFromCompare, showCompareNotice, useCompare, useCompareNotice } from "@/lib/browser/comparar";
import { ScaleIcon } from "./icons";

/** Barra fixa no rodapé com os jogos escolhidos para comparar (até 3). */
export function CompareBar() {
  const items = useCompare();
  const notice = useCompareNotice();
  const pathname = usePathname();
  const visible = !!items && items.length > 0 && pathname !== "/comparar";

  const barRef = useRef<HTMLElement>(null);

  // Espaço embaixo da página do tamanho real da barra (ela quebra em 2 linhas no celular).
  // O CSS em globals.css usa --compare-bar-h; o ResizeObserver mantém a medida em dia.
  useEffect(() => {
    if (!visible) return;
    const body = document.body;
    body.dataset.compareBar = "on";
    const measure = () => {
      if (barRef.current) body.style.setProperty("--compare-bar-h", `${barRef.current.offsetHeight}px`);
    };
    measure();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    if (observer && barRef.current) observer.observe(barRef.current);
    return () => {
      observer?.disconnect();
      delete body.dataset.compareBar;
      body.style.removeProperty("--compare-bar-h");
    };
  }, [visible]);

  // O aviso some sozinho em alguns segundos e ao trocar de página.
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => showCompareNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    showCompareNotice(null);
  }, [pathname]);

  if (!visible || !items) return null;
  const ready = items.length >= 2;
  const href = `/comparar?jogos=${items.map((i) => i.slug).join(",")}`;

  return (
    <section
      ref={barRef}
      aria-label="Comparação"
      className="fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] border-t border-white/10 bg-zinc-950/85 shadow-[0_-12px_40px_rgb(0_0_0/0.5)] backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <p className="flex items-center gap-2 text-sm font-bold text-zinc-100">
          <ScaleIcon className="h-4 w-4 text-cyan-300" />
          <span className="hidden sm:inline">Comparar</span>
        </p>
        <ul className="flex items-center gap-2">
          {items.map((i) => (
            <li key={i.slug} className="relative">
              <div className="relative h-14 w-[2.625rem] overflow-hidden rounded-md bg-zinc-800 ring-1 ring-white/15" title={i.name}>
                {i.coverUrl ? (
                  <Image src={i.coverUrl} alt={i.name} fill sizes="42px" className="object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center p-0.5 text-center text-[9px] leading-tight text-zinc-300">{i.name}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeFromCompare(i.slug)}
                aria-label={`Tirar ${i.name} da comparação`}
                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-900 shadow focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                ×
              </button>
            </li>
          ))}
          {Array.from({ length: MAX_COMPARE - items.length }, (_, n) => (
            <li key={`vazio-${n}`} data-empty-slot aria-hidden="true" className="h-14 w-[2.625rem] rounded-md border border-dashed border-white/25" />
          ))}
        </ul>
        <div className="min-w-0 flex-1 text-sm">
          <p role="status" className="text-amber-300">
            {notice && <span key={notice.id}>{notice.text}</span>}
          </p>
          {!notice && items.length === 1 && <p className="text-zinc-400">Escolha mais 1 jogo para comparar</p>}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={clearCompare}
            className="text-sm font-semibold text-zinc-400 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            Limpar
          </button>
          {ready ? (
            <Link
              href={href}
              className="bg-brand-gradient rounded-full px-4 py-2 text-sm font-bold text-zinc-950 shadow-lg shadow-violet-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            >
              Comparar agora
            </Link>
          ) : (
            <span
              role="link"
              aria-disabled="true"
              tabIndex={0}
              className="cursor-not-allowed rounded-full bg-zinc-800 px-4 py-2 text-sm font-bold text-zinc-500"
            >
              Comparar agora
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
