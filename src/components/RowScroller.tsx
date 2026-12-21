"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

function Arrow({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d={dir === "left" ? "M15 18l-6-6 6-6" : "M9 6l6 6-6 6"} />
    </svg>
  );
}

// Setas: aparecem ao passar o mouse; em telas de toque (sem hover) ficam sempre visíveis.
// Na ponta da fileira, a seta daquele lado some e fica desativada.
const buttonClass =
  "absolute top-[38%] z-10 hidden -translate-y-1/2 rounded-full p-2.5 text-white glass shadow-lg transition hover:scale-110 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-cyan-400 md:flex opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 disabled:pointer-events-none disabled:!opacity-0 motion-reduce:transition-none";

export function RowScroller({ children }: { children: ReactNode }) {
  const listRef = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  function update() {
    const el = listRef.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 1);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
  }

  useEffect(() => {
    update();
    if (typeof ResizeObserver === "undefined" || !listRef.current) return;
    const observer = new ResizeObserver(update);
    observer.observe(listRef.current);
    return () => observer.disconnect();
  }, []);

  function scroll(direction: 1 | -1) {
    const el = listRef.current;
    if (!el) return;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * Math.max(el.clientWidth, 300) * 0.9, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div className="group/row relative">
      <button
        type="button"
        aria-label="Ver anteriores"
        disabled={atStart}
        onClick={() => scroll(-1)}
        className={`${buttonClass} -left-3`}
      >
        <Arrow dir="left" />
      </button>
      <ul
        ref={listRef}
        onScroll={update}
        data-at-start={atStart ? "true" : "false"}
        className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-3 pt-1 [mask-image:linear-gradient(to_right,transparent,black_2rem,black_calc(100%-3rem),transparent)] data-[at-start=true]:[mask-image:linear-gradient(to_right,black,black_calc(100%-3rem),transparent)]"
      >
        {children}
      </ul>
      <button
        type="button"
        aria-label="Ver próximos"
        disabled={atEnd}
        onClick={() => scroll(1)}
        className={`${buttonClass} -right-3`}
      >
        <Arrow dir="right" />
      </button>
    </div>
  );
}
