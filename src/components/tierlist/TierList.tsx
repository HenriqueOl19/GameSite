"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type DragEvent } from "react";
import { useList, type ListItem } from "@/lib/browser/lista";
import { tierStore } from "@/lib/browser/tierList";
import { arrange, EMPTY_TIERS, imageQuery, place, TIERS, type Tier } from "@/lib/tierlist/tiers";
import { ShareImageButton } from "../ShareImageButton";

/** Cor de cada fileira, do topo (S) para baixo. */
const TIER_STYLE: Record<Tier, string> = {
  S: "bg-violet-500 text-zinc-950",
  A: "bg-cyan-400 text-zinc-950",
  B: "bg-emerald-400 text-zinc-950",
  C: "bg-sky-400 text-zinc-950",
  D: "bg-zinc-400 text-zinc-950",
};
const DRAG_TYPE = "text/plain";
const PLACE_BTN =
  "pixel-corners border-2 border-dashed border-cyan-300/70 bg-cyan-400/10 px-3 py-2 text-sm font-bold text-cyan-200 hover:bg-cyan-400/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

const ORDER_BTN =
  "grid h-9 min-w-9 place-items-center pixel-corners bg-zinc-800 px-2 text-sm font-bold text-zinc-100 hover:bg-cyan-400 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-zinc-800 disabled:hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

function GameTile({
  item,
  selected,
  onPick,
  onDropHere,
}: {
  item: ListItem;
  selected: boolean;
  onPick: () => void;
  /** Soltar outro jogo em cima desta capa o põe antes dela. */
  onDropHere?: (slug: string) => void;
}) {
  return (
    <button
      type="button"
      aria-label={item.name}
      aria-pressed={selected}
      title={item.name}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(DRAG_TYPE, item.slug);
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={onDropHere && ((e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
      })}
      onDrop={onDropHere && ((e) => {
        e.preventDefault();
        e.stopPropagation();
        const slug = e.dataTransfer.getData(DRAG_TYPE);
        if (slug && slug !== item.slug) onDropHere(slug);
      })}
      onClick={onPick}
      className={`relative block h-24 w-[4.5rem] shrink-0 cursor-grab overflow-hidden border-2 bg-zinc-800 transition-transform active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:h-28 sm:w-[5.25rem] ${
        selected ? "-translate-y-1 border-cyan-300 shadow-[3px_3px_0_0_#67e8f9]" : "border-zinc-950 hover:-translate-y-0.5"
      } motion-reduce:transition-none`}
    >
      {item.coverUrl ? (
        <Image src={item.coverUrl} alt="" fill sizes="84px" className="pointer-events-none object-cover" draggable={false} />
      ) : (
        <span className="flex h-full items-end p-1 text-left text-[11px] font-bold leading-tight text-zinc-200">{item.name}</span>
      )}
    </button>
  );
}

/** Tier list dos zerados: clica no jogo e depois na fileira (ou arrasta, no computador). */
export function TierList() {
  const list = useList();
  const tiers = tierStore.useValue() ?? EMPTY_TIERS;
  const [selected, setSelected] = useState<string | null>(null);

  const finished = Object.values(list ?? {})
    .filter((i) => i.status === "zerei")
    .sort((a, b) => (b.finishedAt ?? b.addedAt) - (a.finishedAt ?? a.addedAt));
  if (list === null) return null;
  if (finished.length === 0) {
    return (
      <div className="mt-8 border-2 border-dashed border-zinc-700 p-6">
        <p className="text-zinc-300">Marque jogos como Zerei para montar sua tier list.</p>
        <Link href="/minha-lista" className="mt-3 inline-block text-sm font-bold text-cyan-400 hover:text-cyan-300">
          Ir para a Minha lista
        </Link>
      </div>
    );
  }

  const { rows, pool } = arrange(tiers, finished);
  const chosen = selected ? finished.find((g) => g.slug === selected) : undefined;
  const chosenTier = chosen ? TIERS.find((t) => rows[t].some((g) => g.slug === chosen.slug)) : undefined;
  const move = (slug: string, tier: Tier | null, before: string | null = null) => {
    tierStore.set(place(tiers, slug, tier, before));
    setSelected(null);
  };
  /** Muda a posição dentro da fileira e mantém o jogo escolhido, para apertar de novo. */
  const reorder = (slug: string, tier: Tier, before: string | null) => tierStore.set(place(tiers, slug, tier, before));
  const chosenIndex = chosen && chosenTier ? rows[chosenTier].findIndex((g) => g.slug === chosen.slug) : -1;
  const pick = (slug: string) => setSelected((s) => (s === slug ? null : slug));
  const dropOn = (tier: Tier | null) => ({
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      const slug = e.dataTransfer.getData(DRAG_TYPE);
      if (finished.some((g) => g.slug === slug)) move(slug, tier);
    },
  });
  const placedCount = TIERS.reduce((n, t) => n + rows[t].length, 0);

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-3">
        <ShareImageButton
          label="Compartilhar tier list"
          icon={
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12M7 8l5-5 5 5M5 21h14" />
            </svg>
          }
          title="Sua tier list"
          subtitle="Para postar no Instagram, no WhatsApp ou onde quiser."
          src={`/api/og/tierlist?${imageQuery(rows)}`}
          fileName="minha-tier-list-savepoint.png"
          alt="Prévia da sua tier list"
          shareTitle="Minha tier list no SavePoint"
          aspect="aspect-square"
          disabled={placedCount === 0}
        />
        <p role="status" className="text-sm text-zinc-300">
          {chosen ? (chosenTier ? `Mude a fileira de ${chosen.name} ou a posição com as setas.` : `Escolha a fileira de ${chosen.name}.`) : `${placedCount} de ${finished.length} com nota.`}
        </p>
      </div>

      <div className="mt-5 border-2 border-zinc-800 bg-zinc-950/40">
        {TIERS.map((t) => (
          <section key={t} aria-label={`Fileira ${t}`} {...dropOn(t)} className="flex min-h-[7rem] items-stretch border-b-2 border-zinc-800 last:border-b-0 sm:min-h-[8rem]">
            <span aria-hidden="true" className={`grid w-14 shrink-0 place-items-center font-display text-3xl font-extrabold sm:w-20 sm:text-4xl ${TIER_STYLE[t]}`}>
              {t}
            </span>
            <div className="flex flex-1 flex-wrap items-center gap-2 p-2">
              {rows[t].map((g) => (
                <GameTile
                  key={g.slug}
                  item={g}
                  selected={g.slug === selected}
                  onPick={() => pick(g.slug)}
                  onDropHere={(slug) => finished.some((f) => f.slug === slug) && move(slug, t, g.slug)}
                />
              ))}
              {chosen && chosenTier === t && (
                <div role="group" aria-label={`Ordem de ${chosen.name} na fileira`} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => reorder(chosen.slug, t, rows[t][chosenIndex - 1].slug)}
                    disabled={chosenIndex === 0}
                    aria-label={`Mover ${chosen.name} para a esquerda`}
                    className={ORDER_BTN}
                  >
                    <span aria-hidden="true">◀</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => reorder(chosen.slug, t, rows[t][chosenIndex + 2]?.slug ?? null)}
                    disabled={chosenIndex === rows[t].length - 1}
                    aria-label={`Mover ${chosen.name} para a direita`}
                    className={ORDER_BTN}
                  >
                    <span aria-hidden="true">▶</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => reorder(chosen.slug, t, rows[t][0].slug)}
                    disabled={chosenIndex === 0}
                    aria-label={`Pôr ${chosen.name} em primeiro na fileira ${t}`}
                    className={ORDER_BTN}
                  >
                    Primeiro
                  </button>
                </div>
              )}
              {chosen && chosenTier !== t && (
                <button type="button" onClick={() => move(chosen.slug, t)} aria-label={`Colocar ${chosen.name} na fileira ${t}`} className={PLACE_BTN}>
                  Pôr em {t}
                </button>
              )}
            </div>
          </section>
        ))}
      </div>

      <section aria-label="Esperando nota" {...dropOn(null)} className="mt-6 panel p-4">
        <h2 className="font-menu text-lg font-semibold text-white">Esperando nota</h2>
        <div className="mt-3 flex min-h-[6rem] flex-wrap items-center gap-2">
          {pool.map((g) => (
            <GameTile key={g.slug} item={g} selected={g.slug === selected} onPick={() => pick(g.slug)} />
          ))}
          {chosen && chosenTier && (
            <button type="button" onClick={() => move(chosen.slug, null)} aria-label={`Tirar ${chosen.name} da tier list`} className={PLACE_BTN}>
              Tirar da tier list
            </button>
          )}
          {pool.length === 0 && !chosenTier && <p className="text-sm text-zinc-400">Todos os seus zerados já têm nota.</p>}
        </div>
      </section>
      <p className="mt-6 text-xs text-zinc-500">A tier list fica salva neste navegador.</p>
    </div>
  );
}
