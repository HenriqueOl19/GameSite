"use client";

import { useEffect, useState } from "react";

/** Dos jogos dados, os que estão no menor preço dos últimos 90 dias (vazio enquanto carrega ou se falhar). */
export function useLowestNow(slugs: string[]): Set<string> {
  const key = slugs.join(",");
  const [state, setState] = useState<{ key: string; slugs: Set<string> }>({ key: "", slugs: new Set() });
  useEffect(() => {
    if (!key) return;
    let alive = true;
    fetch(`/api/precos/minimos?jogos=${encodeURIComponent(key)}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ slugs?: unknown }>) : { slugs: [] }))
      .catch(() => ({ slugs: [] }))
      .then((b) => {
        if (!alive) return;
        const list = Array.isArray(b.slugs) ? b.slugs.filter((s): s is string => typeof s === "string") : [];
        setState({ key, slugs: new Set(list) });
      });
    return () => {
      alive = false;
    };
  }, [key]);
  return state.key === key ? state.slugs : new Set();
}
