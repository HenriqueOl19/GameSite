"use client";

import { useEffect } from "react";
import { setCompare, type CompareItem } from "@/lib/browser/comparar";

/** Ao abrir /comparar, a seleção salva no navegador passa a ser a da URL. */
export function CompareSync({ items }: { items: CompareItem[] }) {
  const key = items.map((i) => i.slug).join(",");
  useEffect(() => {
    setCompare(items);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}
