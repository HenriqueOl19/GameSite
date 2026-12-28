"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { backlogOrder, useList, type ListItem } from "@/lib/browser/lista";
import { useWishlistDeals } from "@/lib/browser/promocoesDesejos";
import { useTimesToBeat } from "@/lib/browser/tempos";
import { formatHours, isEndless } from "@/lib/catalog/ficha";
import { Cris } from "../Cris";

const LINK = "mt-1.5 inline-block text-sm font-bold text-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300";

/** O jogo para continuar: o "Jogando" salvo por último; sem ele, o próximo do "Quero jogar". */
function pick(items: ListItem[]): ListItem | null {
  const playing = items.filter((i) => i.status === "jogando").sort((a, b) => b.addedAt - a.addedAt)[0];
  return playing ?? backlogOrder(items.filter((i) => i.status === "quero"))[0] ?? null;
}

/** Quanto jogou e quanto falta, pelas horas da Steam e o tempo médio para zerar. */
function progress(item: ListItem, time: number | undefined): string {
  const minutes = item.steamMinutes ?? 0;
  if (minutes < 60) return "";
  const hours = Math.round(minutes / 60);
  const played = ` ${hours} h jogadas`;
  if (time === undefined || isEndless(time)) return `${played}.`;
  const left = time - minutes * 60;
  return left >= 3600 ? `${played}, faltam umas ${formatHours(left)} para a história.` : `${played}, está quase no fim.`;
}

/** O recado do Cris no topo da home: onde a pessoa parou, a promoção de um jogo que falta comprar ou as boas-vindas. */
export function ContinueNote() {
  const list = useList();
  const deals = useWishlistDeals();
  const item = list ? pick(Object.values(list)) : null;
  const times = useTimesToBeat(item?.status === "jogando" ? [item.id] : []);
  const dealCount = deals ? Object.keys(deals).length : 0;

  let body: ReactNode;
  if (item?.status === "jogando") {
    body = (
      <>
        <p>
          Você parou em <strong className="text-white">{item.name}</strong>.{progress(item, times[item.id])}
        </p>
        <Link href={`/jogo/${item.slug}`} className={LINK}>
          Continuar de onde parei
        </Link>
      </>
    );
  } else if (item) {
    body = (
      <>
        <p>
          Que tal começar <strong className="text-white">{item.name}</strong>? É o próximo da sua fila.
        </p>
        <Link href={`/jogo/${item.slug}`} className={LINK}>
          Ver o jogo
        </Link>
      </>
    );
  } else {
    body = (
      <>
        <p>Oi, eu sou o Cris! Salve jogos com o ♡ e eu guardo seu progresso.</p>
        <Link href="/minha-lista" className={LINK}>
          Abrir minha lista
        </Link>
      </>
    );
  }

  return (
    <section aria-label="Recado do Cris" className="panel flex items-center gap-4 p-4 text-[15px] text-zinc-200">
      <Cris className="animate-crystal h-14 w-12 shrink-0" />
      <div className="min-w-0">
        {body}
        {dealCount > 0 && (
          <p className="mt-2 border-t-2 border-zinc-800 pt-2 text-sm">
            Psiu: {dealCount === 1 ? "um jogo que você quer comprar entrou" : `${dealCount} jogos que você quer comprar entraram`} em promoção.{" "}
            <Link href="/minha-lista#lista-vitrine" className="font-bold text-violet-400 underline underline-offset-2">
              Ver
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
