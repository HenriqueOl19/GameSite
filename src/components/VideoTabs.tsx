"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { GameVideo } from "@/lib/catalog/types";

/**
 * Vários trailers em abas. O player do YouTube só é carregado quando a pessoa clica em
 * "Assistir" (até lá é só a miniatura): a página fica leve e não chama o YouTube à toa.
 */
export function VideoTabs({ videos, gameName }: { videos: GameVideo[]; gameName: string }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();

  if (videos.length === 0) return null;
  const current = videos[Math.min(active, videos.length - 1)];

  function select(i: number, focus = false) {
    setActive(i);
    setPlaying(false);
    if (focus) tabs.current[i]?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const n = videos.length;
    const next =
      e.key === "ArrowRight" ? (active + 1) % n
      : e.key === "ArrowLeft" ? (active - 1 + n) % n
      : e.key === "Home" ? 0
      : e.key === "End" ? n - 1
      : null;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  }

  const multi = videos.length > 1;
  const panelId = `${id}-painel`;

  return (
    <div className="mb-4">
      {multi && (
        <div role="tablist" aria-label="Trailers" className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
          {videos.map((v, i) => (
            <button
              key={v.videoId}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-aba-${i}`}
              aria-selected={i === active}
              aria-controls={panelId}
              tabIndex={i === active ? 0 : -1}
              onClick={() => select(i)}
              onKeyDown={onKeyDown}
              className={`shrink-0 pixel-corners border px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${
                i === active
                  ? "border-violet-400/70 bg-violet-500/20 text-white"
                  : "border-white/10 bg-white/5 text-zinc-300 hover:border-white/25 hover:text-white"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
      <div
        id={panelId}
        {...(multi ? { role: "tabpanel", "aria-labelledby": `${id}-aba-${active}` } : {})}
        className="relative aspect-video w-full overflow-hidden rounded-xl bg-zinc-900 ring-1 ring-white/10"
      >
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${current.videoId}?autoplay=1`}
            title={`${gameName}: ${current.label}`}
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Assistir: ${current.label}`}
            className="group absolute inset-0 h-full w-full focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-cyan-300"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://i.ytimg.com/vi/${current.videoId}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
            />
            <span className="absolute inset-0 grid place-items-center">
              <span className="bg-brand-gradient grid h-16 w-16 place-items-center rounded-full shadow-2xl shadow-black/60 transition-transform group-hover:scale-110">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="ml-1 h-7 w-7 text-white" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
