"use client";

import { useEffect, useRef, useState } from "react";
import { igdbWebp } from "@/lib/catalog/images";

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

const controlClass =
  "glass rounded-full p-3 text-white transition hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-cyan-400";

export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastOpened = useRef(0);

  const count = images.length;
  const isOpen = open !== null;

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    // Ouvimos o teclado no documento inteiro: um clique na imagem tira o foco do diálogo,
    // e Esc e as setas precisam continuar funcionando mesmo assim.
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(null);
        thumbs.current[lastOpened.current]?.focus();
      } else if (e.key === "ArrowRight" && count > 1) {
        setOpen((i) => (i === null ? i : (i + 1) % count));
      } else if (e.key === "ArrowLeft" && count > 1) {
        setOpen((i) => (i === null ? i : (i - 1 + count) % count));
      } else if (e.key === "Tab") {
        // Mantém o foco dentro do diálogo.
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>("button");
        if (!focusable || focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const inside = dialogRef.current?.contains(document.activeElement);
        if (!inside) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [isOpen, count]);

  if (count === 0) return null;

  function openAt(i: number) {
    lastOpened.current = i;
    setOpen(i);
  }

  function close() {
    setOpen(null);
    thumbs.current[lastOpened.current]?.focus();
  }

  function go(delta: number) {
    setOpen((i) => (i === null ? i : (i + delta + count) % count));
  }


  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((src, i) => (
          <li key={src}>
            <button
              ref={(el) => {
                thumbs.current[i] = el;
              }}
              type="button"
              aria-label={`Abrir imagem ${i + 1} de ${count}`}
              onClick={() => openAt(i)}
              className="group block w-full overflow-hidden rounded-xl ring-1 ring-white/10 transition hover:ring-violet-400/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={igdbWebp(src, "screenshot_med")}
                alt=""
                loading="lazy"
                className="aspect-video w-full object-cover transition duration-300 group-hover:scale-105 motion-reduce:transition-none"
              />
            </button>
          </li>
        ))}
      </ul>

      {open !== null && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Imagens de ${title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 backdrop-blur-sm"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={igdbWebp(images[open], "1080p")}
            alt={`Imagem ${open + 1} de ${count} de ${title}`}
            className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
          />
          <button ref={closeRef} type="button" aria-label="Fechar" onClick={close} className={`${controlClass} absolute right-4 top-4`}>
            <Icon d="M6 6l12 12M18 6L6 18" />
          </button>
          {count > 1 && (
            <>
              <button
                type="button"
                aria-label="Imagem anterior"
                onClick={() => go(-1)}
                className={`${controlClass} absolute left-4 top-1/2 -translate-y-1/2`}
              >
                <Icon d="M15 18l-6-6 6-6" />
              </button>
              <button
                type="button"
                aria-label="Próxima imagem"
                onClick={() => go(1)}
                className={`${controlClass} absolute right-4 top-1/2 -translate-y-1/2`}
              >
                <Icon d="M9 6l6 6-6 6" />
              </button>
              <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm text-zinc-300" aria-live="polite">
                {open + 1} / {count}
              </p>
            </>
          )}
        </div>
      )}
    </>
  );
}
