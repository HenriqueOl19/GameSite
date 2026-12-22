"use client";

import { useList } from "@/lib/browser/lista";

/** Selo com o número de jogos da Minha lista. Só aparece no navegador, depois de ler. */
export function ListCountBadge() {
  const list = useList();
  const count = list ? Object.keys(list).length : 0;
  if (count === 0) return null;
  return (
    <>
      <span
        data-badge
        aria-hidden="true"
        className="bg-brand-gradient ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none text-white"
      >
        {count}
      </span>
      <span className="sr-only">, {count === 1 ? "1 jogo" : `${count} jogos`}</span>
    </>
  );
}
