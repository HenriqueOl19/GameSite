"use client";

import Image from "next/image";
import Link from "next/link";
import { backlogOrder, useList, type ListItem } from "@/lib/browser/lista";
import { formatSteamTime } from "@/lib/browser/steam";

const PRIMARY =
  "bg-brand-gradient pixel-corners px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";
const SECONDARY =
  "pixel-corners bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

/** O jogo para continuar: o "Jogando" salvo por último; sem ele, o próximo do "Quero jogar". */
function pick(items: ListItem[]): { item: ListItem; label: string } | null {
  const playing = items.filter((i) => i.status === "jogando").sort((a, b) => b.addedAt - a.addedAt)[0];
  if (playing) return { item: playing, label: "Continuar" };
  const next = backlogOrder(items.filter((i) => i.status === "quero"))[0];
  return next ? { item: next, label: "Próximo da fila" } : null;
}

/** Abertura da home: com lista, um arquivo salvo para continuar de onde parou; sem lista, os convites. */
export function ContinueSlot() {
  const list = useList();
  const choice = list ? pick(Object.values(list)) : null;

  if (!choice) {
    return (
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/minha-lista" className={PRIMARY}>
          Abrir minha lista
        </Link>
        <Link href="/match" className={SECONDARY}>
          Achar um jogo novo
        </Link>
      </div>
    );
  }

  const { item, label } = choice;
  const steam = item.steamMinutes !== undefined && item.steamMinutes > 0 ? formatSteamTime(item.steamMinutes) : null;
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <Link
        href={`/jogo/${item.slug}`}
        aria-label={`${label}: ${item.name}`}
        className="group pixel-corners relative flex max-w-sm items-center gap-3 border-2 border-cyan-400/70 bg-zinc-900/80 py-2 pl-8 pr-4 transition-colors hover:border-cyan-400 hover:bg-zinc-800/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        <span aria-hidden="true" className="font-pixel animate-cursor absolute left-2.5 text-cyan-400">
          ▶
        </span>
        <span className="relative h-16 w-12 shrink-0 overflow-hidden bg-zinc-800">
          {item.coverUrl && <Image src={item.coverUrl} alt="" fill sizes="48px" className="object-cover" />}
        </span>
        <span className="min-w-0">
          <span className="font-pixel block text-[11px] text-cyan-300">{label}</span>
          <span className="block truncate font-bold text-white">{item.name}</span>
          {steam && <span className="block text-xs text-zinc-400">{steam}</span>}
        </span>
      </Link>
      <Link href="/minha-lista" className={SECONDARY}>
        Abrir minha lista
      </Link>
    </div>
  );
}
