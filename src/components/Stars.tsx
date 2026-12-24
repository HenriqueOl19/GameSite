"use client";

import { useRef, type KeyboardEvent } from "react";

const PATH = "M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z";

function Star({ filled, className }: { filled: number; className: string }) {
  // filled: 0, 0.5 ou 1
  return (
    <span className={`relative inline-block ${className}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full text-zinc-600" fill="currentColor">
        <path d={PATH} />
      </svg>
      {filled > 0 && (
        <span className="absolute inset-0 overflow-hidden" style={{ width: `${filled * 100}%` }}>
          <svg viewBox="0 0 24 24" className={`h-full text-amber-300 ${className}`} fill="currentColor">
            <path d={PATH} />
          </svg>
        </span>
      )}
    </span>
  );
}

/** Estrelas só para ler (aceita meia estrela na média). */
export function StarsView({ value, size = "h-4 w-4", who }: { value: number; size?: string; /** De quem é a nota, no nome lido pelo leitor de tela. */ who?: string }) {
  const rounded = Math.round(value * 2) / 2;
  const label = `${who ? `${who}: ` : ""}${String(rounded).replace(".", ",")} de 5 estrelas`;
  return (
    <span role="img" aria-label={label} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} filled={rounded >= i ? 1 : rounded >= i - 0.5 ? 0.5 : 0} className={size} />
      ))}
    </span>
  );
}

/** Escolher de 1 a 5 estrelas: clique ou setas do teclado (grupo de opções). */
export function StarsInput({ value, onChange, label = "Sua nota" }: { value: number; onChange: (v: number) => void; label?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent) => {
    const delta = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = Math.min(5, Math.max(1, (value || 0) + delta));
    onChange(next);
    refs.current[next - 1]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKey} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          ref={(el) => {
            refs.current[i - 1] = el;
          }}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={`${i} ${i === 1 ? "estrela" : "estrelas"}`}
          tabIndex={value === i || (!value && i === 1) ? 0 : -1}
          onClick={() => onChange(i)}
          className="rounded focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          <Star filled={value >= i ? 1 : 0} className="h-7 w-7" />
        </button>
      ))}
    </div>
  );
}
