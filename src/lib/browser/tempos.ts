"use client";

import { useEffect, useState } from "react";

const CHUNK = 100;

/** Tempo para zerar (segundos, por id do IGDB) dos jogos dados; {} enquanto carrega ou se falhar. */
export function useTimesToBeat(ids: number[]): Record<number, number> {
  return useTimesToBeatLoaded(ids) ?? {};
}

/** Como useTimesToBeat, mas null enquanto carrega (sem jogos, {} na hora). */
export function useTimesToBeatLoaded(ids: number[]): Record<number, number> | null {
  const key = [...new Set(ids)].sort((a, b) => a - b).join(",");
  const [state, setState] = useState<{ key: string; times: Record<number, number> }>({ key: "", times: {} });
  useEffect(() => {
    if (!key) return;
    let alive = true;
    const list = key.split(",");
    const chunks: string[][] = [];
    for (let i = 0; i < list.length; i += CHUNK) chunks.push(list.slice(i, i + CHUNK));
    Promise.all(
      chunks.map((c) =>
        fetch(`/api/tempos?ids=${c.join(",")}`)
          .then((r) => (r.ok ? (r.json() as Promise<{ tempos?: Record<string, unknown> }>) : { tempos: {} }))
          .catch(() => ({ tempos: {} as Record<string, unknown> })),
      ),
    ).then((pages) => {
      if (!alive) return;
      const times: Record<number, number> = {};
      for (const p of pages) for (const [id, v] of Object.entries(p.tempos ?? {})) if (typeof v === "number" && v > 0) times[Number(id)] = v;
      setState({ key, times });
    });
    return () => {
      alive = false;
    };
  }, [key]);
  if (!key) return {};
  return state.key === key ? state.times : null;
}
