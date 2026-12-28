"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { GameSummary } from "@/lib/catalog/types";

type Suggestions = { games: GameSummary[]; styles: { slug: string; name: string }[] };

const DEBOUNCE_MS = 250;
const EMPTY: Suggestions = { games: [], styles: [] };

export function SearchBox() {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestions>(EMPTY);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/busca?q=${encodeURIComponent(term)}`);
        const data = (await res.json()) as Suggestions;
        if (!cancelled) {
          setResults(data);
          setOpen(true);
        }
      } catch {
        if (!cancelled) setResults(EMPTY);
      }
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  // Abaixo de 2 letras, sugestões antigas não aparecem.
  const visible = query.trim().length >= 2 ? results : EMPTY;
  const hasResults = visible.games.length > 0 || visible.styles.length > 0;

  return (
    <form
      ref={boxRef}
      role="search"
      className="relative w-full max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        const term = query.trim();
        if (term) go(`/busca?q=${encodeURIComponent(term)}`);
      }}
    >
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => hasResults && setOpen(true)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        placeholder="🔍 Jogo ou estilo…"
        aria-label="Buscar jogo ou estilo"
        aria-controls={open && hasResults ? listId : undefined}
        className="w-full rounded-md bg-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none ring-1 ring-white/10 focus:ring-violet-400"
      />
      {open && hasResults && (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-96 overflow-y-auto rounded-md bg-zinc-900 p-2 shadow-xl ring-1 ring-white/10"
        >
          {visible.games.length > 0 && (
            <div role="group" aria-labelledby={`${listId}-jogos`}>
              <p id={`${listId}-jogos`} className="px-2 py-1 text-xs font-semibold uppercase text-zinc-500">
                Jogos
              </p>
              {visible.games.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => go(`/jogo/${g.slug}`)}
                  className="flex w-full items-center gap-3 rounded px-2 py-1.5 text-left text-sm text-zinc-100 hover:bg-zinc-800"
                >
                  {g.coverUrl ? (
                    // Miniatura pequena: não precisa do otimizador de imagens.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={g.coverUrl} alt="" className="h-10 w-8 shrink-0 rounded object-cover" />
                  ) : (
                    <span className="h-10 w-8 shrink-0 rounded bg-zinc-700" />
                  )}
                  <span className="truncate">{g.name}</span>
                  {g.year !== null && <span className="ml-auto text-xs text-zinc-500">{g.year}</span>}
                </button>
              ))}
            </div>
          )}
          {visible.styles.length > 0 && (
            <div role="group" aria-labelledby={`${listId}-estilos`} className="mt-1">
              <p id={`${listId}-estilos`} className="px-2 py-1 text-xs font-semibold uppercase text-zinc-500">
                Estilos
              </p>
              {visible.styles.map((s) => (
                <button
                  key={s.slug}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => go(`/estilo/${s.slug}`)}
                  className="block w-full rounded px-2 py-1.5 text-left text-sm text-zinc-100 hover:bg-zinc-800"
                >
                  {s.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </form>
  );
}
