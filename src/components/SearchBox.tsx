"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useRecent } from "@/lib/browser/vistos";
import type { GameSummary } from "@/lib/catalog/types";

type Suggestions = { games: GameSummary[]; styles: { slug: string; name: string }[] };
type Option = { href: string; key: string };

const DEBOUNCE_MS = 250;
const EMPTY: Suggestions = { games: [], styles: [] };
/** Jogos vistos por último mostrados com a busca vazia. */
const RECENT_IN_SEARCH = 5;

/** Está digitando em algum campo? Aí "/" é só uma barra. */
function isTyping(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (el as HTMLElement).isContentEditable;
}

/** `ai`: a busca com IA está ligada no site (oferece mandar frases para ela). */
export function SearchBox({ ai = false }: { ai?: boolean }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestions>(EMPTY);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recent = useRecent() ?? [];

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
          setActive(-1);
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
    // "/" ou Ctrl/Cmd+K de qualquer lugar da página vai para a busca.
    const shortcut = (e: globalThis.KeyboardEvent) => {
      const slash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(document.activeElement);
      const k = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
      if (!slash && !k) return;
      e.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", shortcut);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", shortcut);
    };
  }, []);

  /** Fecha as sugestões e tira o foco do campo (no celular, isso também fecha o teclado). */
  function close() {
    setOpen(false);
    setActive(-1);
    inputRef.current?.blur();
  }

  function go(href: string) {
    close();
    router.push(href);
  }

  // Abaixo de 2 letras, sugestões antigas não aparecem; com a busca vazia, os vistos por último.
  const searching = query.trim().length >= 2;
  const visible = searching ? results : EMPTY;
  const recentShown = !searching && query.trim() === "" ? recent.slice(0, RECENT_IN_SEARCH) : [];
  // Uma frase (3 palavras ou mais) pode ser um pedido para a busca com IA.
  const askAi = ai && searching && query.trim().split(/\s+/).length >= 3;
  const aiHref = `/busca?${new URLSearchParams({ pedido: query.trim() }).toString()}`;
  const options: Option[] = [
    ...recentShown.map((g) => ({ href: `/jogo/${g.slug}`, key: `v-${g.slug}` })),
    ...visible.games.map((g) => ({ href: `/jogo/${g.slug}`, key: `g-${g.id}` })),
    ...visible.styles.map((s) => ({ href: `/estilo/${s.slug}`, key: `s-${s.slug}` })),
    ...(askAi ? [{ href: aiHref, key: "ia" }] : []),
  ];
  const hasResults = options.length > 0;
  const expanded = open && hasResults;
  const optionId = (key: string) => `${listId}-${key}`;
  const activeKey = expanded && active >= 0 && active < options.length ? options[active].key : null;

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!hasResults) return;
      e.preventDefault();
      setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i < 0 && step < 0 ? options.length - 1 : (i + step + options.length) % options.length));
      return;
    }
    if (e.key === "Enter" && activeKey) {
      e.preventDefault();
      go(options[active].href);
    }
  }

  const optionClass = (key: string) => `w-full rounded px-2 py-1.5 text-left text-sm text-zinc-100 hover:bg-zinc-800 ${activeKey === key ? "bg-zinc-800 ring-1 ring-violet-400/60" : ""}`;

  const gameOption = (g: GameSummary, key: string) => (
    <button
      key={key}
      id={optionId(key)}
      type="button"
      role="option"
      aria-selected={activeKey === key}
      tabIndex={-1}
      onClick={() => go(`/jogo/${g.slug}`)}
      className={`flex items-center gap-3 ${optionClass(key)}`}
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
  );

  const groupTitle = "px-2 py-1 text-xs font-semibold uppercase text-zinc-500";

  return (
    <form
      ref={boxRef}
      role="search"
      className={`relative w-full max-w-md ${
        open
          ? "max-sm:fixed max-sm:inset-x-0 max-sm:top-0 max-sm:z-40 max-sm:flex max-sm:max-w-none max-sm:items-center max-sm:gap-2 max-sm:border-b-2 max-sm:border-zinc-800 max-sm:bg-zinc-950 max-sm:px-4 max-sm:py-3"
          : ""
      }`}
      onSubmit={(e) => {
        e.preventDefault();
        const term = query.trim();
        if (term) go(`/busca?q=${encodeURIComponent(term)}`);
      }}
    >
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(-1);
          if (e.target.value.trim() === "") setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="🔍 Jogo ou estilo…"
        aria-label="Buscar jogo ou estilo"
        aria-keyshortcuts="/ Control+K Meta+K"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-activedescendant={activeKey ? optionId(activeKey) : undefined}
        className="peer w-full min-w-0 rounded-md bg-zinc-800 px-3 py-2 pr-9 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-500 outline-none ring-1 ring-white/10 focus:ring-violet-400"
      />
      {/* Dica do atalho: some ao focar ou digitar. */}
      {query === "" && (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-white/15 px-1.5 text-xs text-zinc-400 peer-focus:hidden md:block"
        >
          /
        </kbd>
      )}
      {open && (
        <button
          type="button"
          onClick={close}
          aria-label="Fechar a busca"
          className="shrink-0 pixel-corners px-2 py-2 text-sm font-bold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:hidden"
        >
          Fechar
        </button>
      )}
      {expanded && (
        <div
          id={listId}
          role="listbox"
          aria-label="Sugestões"
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-96 max-sm:inset-x-3 max-sm:max-h-[70vh] overflow-y-auto rounded-md bg-zinc-900 p-2 shadow-xl ring-1 ring-white/10"
        >
          {recentShown.length > 0 && (
            <div role="group" aria-labelledby={`${listId}-vistos`}>
              <p id={`${listId}-vistos`} className={groupTitle}>
                Vistos por último
              </p>
              {recentShown.map((g) => gameOption(g, `v-${g.slug}`))}
            </div>
          )}
          {visible.games.length > 0 && (
            <div role="group" aria-labelledby={`${listId}-jogos`}>
              <p id={`${listId}-jogos`} className={groupTitle}>
                Jogos
              </p>
              {visible.games.map((g) => gameOption(g, `g-${g.id}`))}
            </div>
          )}
          {visible.styles.length > 0 && (
            <div role="group" aria-labelledby={`${listId}-estilos`} className="mt-1">
              <p id={`${listId}-estilos`} className={groupTitle}>
                Estilos
              </p>
              {visible.styles.map((s) => (
                <button
                  key={s.slug}
                  id={optionId(`s-${s.slug}`)}
                  type="button"
                  role="option"
                  aria-selected={activeKey === `s-${s.slug}`}
                  tabIndex={-1}
                  onClick={() => go(`/estilo/${s.slug}`)}
                  className={`block ${optionClass(`s-${s.slug}`)}`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          )}
          {askAi && (
            <button
              id={optionId("ia")}
              type="button"
              role="option"
              aria-selected={activeKey === "ia"}
              tabIndex={-1}
              onClick={() => go(aiHref)}
              className={`mt-1 block border-t border-white/10 pt-2 font-semibold text-cyan-300 ${optionClass("ia")}`}
            >
              {`Perguntar à IA: “${query.trim()}”`}
            </button>
          )}
        </div>
      )}
    </form>
  );
}
