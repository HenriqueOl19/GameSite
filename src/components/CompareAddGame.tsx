"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import type { GameSummary } from "@/lib/catalog/types";

const DEBOUNCE_MS = 250;

/** Campo para buscar um jogo e pôr na comparação (vai para /comparar?jogos=…,novo). */
export function CompareAddGame({ current }: { current: string[] }) {
  const router = useRouter();
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ term: string; games: GameSummary[] } | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/busca?q=${encodeURIComponent(term)}`);
        const data = (await res.json()) as { games?: GameSummary[] };
        if (!cancelled) setResults({ term, games: data.games ?? [] });
      } catch {
        if (!cancelled) setResults({ term, games: [] });
      }
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  // Resultados antigos não aparecem com menos de 2 letras.
  const shown = query.trim().length >= 2 && results ? results.games.filter((g) => !current.includes(g.slug)).slice(0, 6) : null;

  return (
    <div className="w-full min-w-48">
      <label htmlFor={inputId} className="sr-only">
        Adicionar jogo à comparação
      </label>
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar um jogo…"
        autoComplete="off"
        className="w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-cyan-300"
      />
      {shown && (
        <div aria-live="polite" className="mt-2">
          {shown.length === 0 ? (
            <p className="px-1 text-xs text-zinc-500">Nenhum jogo encontrado.</p>
          ) : (
            <ul className="max-h-72 space-y-1 overflow-y-auto">
              {shown.map((g) => (
                <li key={g.id}>
                  <button
                    type="button"
                    onClick={() => router.push(`/comparar?jogos=${[...current, g.slug].join(",")}`)}
                    aria-label={`Adicionar ${g.name}${g.year !== null ? ` (${g.year})` : ""}`}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm text-zinc-100 hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300"
                  >
                    {g.coverUrl ? (
                      // Miniatura pequena: não precisa do otimizador de imagens.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={g.coverUrl} alt="" className="h-10 w-8 shrink-0 rounded object-cover" />
                    ) : (
                      <span className="h-10 w-8 shrink-0 rounded bg-zinc-700" />
                    )}
                    <span className="min-w-0 flex-1 truncate">{g.name}</span>
                    {g.year !== null && <span className="text-xs text-zinc-500">{g.year}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
