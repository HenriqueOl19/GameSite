"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Toda troca de página (ou de filtros na URL) começa no topo, na hora.
 * O Next só rola quando o começo do conteúdo novo não está visível; aqui é sempre.
 * Links com # para uma seção da página são respeitados.
 */
export function ScrollToTop() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const key = `${pathname}?${search}`;
  const previous = useRef(key);

  useEffect(() => {
    if (previous.current === key) return; // primeira carga: o navegador cuida
    previous.current = key;
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [key]);

  return null;
}
