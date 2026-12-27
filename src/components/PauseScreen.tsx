"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { backlogOrder, saveToList, useList, type ListItem, type ListStatus } from "@/lib/browser/lista";
import { playerLevel, type PlayerLevel } from "@/lib/browser/nivel";
import { useWishlistDeals } from "@/lib/browser/promocoesDesejos";
import { announceSaved } from "@/lib/browser/salvoAviso";
import { formatSteamTime } from "@/lib/browser/steam";
import { useTimesToBeat } from "@/lib/browser/tempos";
import { ENDLESS_HOURS, formatHours, isEndless } from "@/lib/catalog/ficha";
import { Cris } from "./Cris";

const PRIMARY =
  "bg-brand-gradient pixel-corners px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";
const SECONDARY =
  "pixel-corners bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

type Choice = { item: ListItem; label: string };

/** O jogo para continuar: o "Jogando" salvo por último; sem ele, o próximo do "Quero jogar". */
function pick(items: ListItem[]): Choice | null {
  const playing = items.filter((i) => i.status === "jogando").sort((a, b) => b.addedAt - a.addedAt)[0];
  if (playing) return { item: playing, label: "Continuar" };
  const next = backlogOrder(items.filter((i) => i.status === "quero"))[0];
  return next ? { item: next, label: "Próximo da fila" } : null;
}

const MENU = [
  { href: "/em-alta", label: "Em alta" },
  { href: "/promocoes", label: "Promoções" },
  { href: "/desafio", label: "Desafio do dia" },
  { href: "/match", label: "Match" },
  { href: "/minha-lista", label: "Minha lista" },
  { href: "/surpresa", label: "Me surpreenda" },
];

/** Menu de pausa: itens grandes em pixel, com o cursor ▶ no primeiro e no que está sob o mouse ou foco. */
function PauseMenu({ continueHref }: { continueHref: string }) {
  const entries = [{ href: continueHref, label: "Continuar" }, ...MENU];
  return (
    <nav aria-label="Menu de pausa" className="mt-3">
      <ul className="grid grid-cols-2 gap-x-4 md:grid-cols-1">
        {entries.map((m, i) => {
          const first = i === 0;
          return (
            <li key={m.label}>
              <Link
                href={m.href}
                className={`group/menu font-menu relative flex items-center whitespace-nowrap py-1 pl-6 text-lg font-semibold outline-none transition-colors sm:text-2xl md:pl-9 md:text-[1.75rem] md:leading-[1.4] ${
                  first ? "text-cyan-300" : "text-zinc-400 hover:text-cyan-300 focus-visible:text-cyan-300"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-0 text-cyan-400 ${
                    first ? "animate-cursor" : "opacity-0 group-hover/menu:animate-cursor group-hover/menu:opacity-100 group-focus-visible/menu:opacity-100"
                  }`}
                >
                  ▶
                </span>
                <span className="transition-transform group-hover/menu:translate-x-1">{m.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Nível do jogador, como num HUD: número, blocos de progresso e quanto falta. */
function LevelHud({ level }: { level: PlayerLevel }) {
  const left = level.toNext === 1 ? "Zere mais 1 jogo para subir de nível" : `Zere mais ${level.toNext} jogos para subir de nível`;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b-2 border-zinc-800 pb-4">
      <span className="bg-brand-gradient font-pixel px-2 py-1 text-xs text-zinc-950">Nv. {level.level}</span>
      <span role="img" aria-label={`${level.progress} de ${level.perLevel} jogos zerados neste nível`} className="flex gap-1">
        {Array.from({ length: level.perLevel }, (_, i) => (
          <span key={i} className={`h-3 w-7 ${i < level.progress ? "bg-cyan-400" : "bg-zinc-700"}`} />
        ))}
      </span>
      <span className="text-xs text-zinc-400">{left}</span>
      <span className="font-pixel ml-auto text-xs text-violet-400">{level.finished === 1 ? "1 zerado" : `${level.finished} zerados`}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-zinc-950/70 px-3 py-2">
      <dt className="text-[11px] text-zinc-400">{label}</dt>
      <dd className="mt-0.5 font-display text-sm font-bold text-white sm:text-lg">{value}</dd>
    </div>
  );
}

/** O arquivo para continuar: capa, horas, tempo para zerar, nota e a próxima ação. */
function SaveFile({ choice }: { choice: Choice }) {
  const { item, label } = choice;
  const times = useTimesToBeat([item.id]);
  const time = times[item.id];
  const steam = item.steamMinutes !== undefined && item.steamMinutes > 0 ? formatSteamTime(item.steamMinutes) : "Sem registro";
  const toBeat = time === undefined ? "Sem dado" : isEndless(time) ? `Mais de ${ENDLESS_HOURS} h` : formatHours(time);
  const next: { status: ListStatus; label: string } =
    item.status === "jogando" ? { status: "zerei", label: "Marcar como zerado" } : { status: "jogando", label: "Começar a jogar" };
  return (
    <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 sm:gap-x-6">
      <span className="relative h-28 w-[5.25rem] shrink-0 overflow-hidden border-2 border-zinc-950 bg-zinc-800 sm:row-span-2 sm:h-48 sm:w-36">
        {item.coverUrl && <Image src={item.coverUrl} alt="" fill sizes="144px" className="object-cover" />}
      </span>
      <div className="min-w-0">
        <p className="font-pixel text-xs text-cyan-300">{label}</p>
        <h2 className="font-menu mt-1 text-2xl font-semibold leading-tight text-white sm:text-4xl">{item.name}</h2>
      </div>
      <div className="col-span-2 min-w-0 sm:col-span-1">
        <dl className="mt-4 grid grid-cols-3 gap-2">
          <Stat label="Tempo jogado" value={steam} />
          <Stat label="Para zerar" value={toBeat} />
          <Stat label="Nota" value={item.rating === null ? "Sem nota" : String(Math.round(item.rating))} />
        </dl>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href={`/jogo/${item.slug}`} className={PRIMARY}>
            Abrir jogo
          </Link>
          <button
            type="button"
            onClick={() => {
              saveToList(item, next.status);
              announceSaved(item.name, next.status);
            }}
            className={SECONDARY}
          >
            {next.label}
          </button>
        </div>
      </div>
    </div>
  );
}

function Welcome() {
  return (
    <div className="mt-5">
      <p className="font-pixel text-xs text-cyan-300">Nenhum arquivo salvo</p>
      <h2 className="font-menu mt-1 text-3xl font-semibold leading-tight text-white sm:text-4xl">Seu progresso fica salvo aqui.</h2>
      <p className="mt-3 max-w-xl text-zinc-300">Marque o que está jogando, o que zerou e o que quer jogar. A gente lembra por você.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/minha-lista" className={PRIMARY}>
          Abrir minha lista
        </Link>
        <Link href="/match" className={SECONDARY}>
          Achar um jogo novo
        </Link>
      </div>
    </div>
  );
}

/** O Cris com um recado: promoção na lista de desejos, onde a pessoa parou ou as boas-vindas. */
function CrisTip({ choice, deals }: { choice: Choice | null; deals: number }) {
  let tip: ReactNode;
  if (deals > 0) {
    tip = (
      <>
        Psiu! {deals === 1 ? "Um jogo da sua lista de desejos entrou" : `${deals} jogos da sua lista de desejos entraram`} em promoção.{" "}
        <Link href="/minha-lista#lista-desejo" className="font-bold text-violet-700 underline underline-offset-2">
          Ver na lista
        </Link>
      </>
    );
  } else if (choice?.item.status === "jogando") {
    tip = `Você parou em ${choice.item.name}. Bora continuar?`;
  } else if (choice) {
    tip = `Que tal começar ${choice.item.name}?`;
  } else {
    tip = "Oi, eu sou o Cris! Salve jogos com o ♡ e eu guardo seu progresso.";
  }
  return (
    <div className="mt-6 flex items-end gap-3">
      <Cris className="animate-crystal h-14 w-12 shrink-0" />
      <p className="relative mb-6 max-w-xs bg-zinc-100 px-3 py-2 text-sm font-semibold text-zinc-900 shadow-[4px_4px_0_rgb(0_0_0/0.45)]">
        <span aria-hidden="true" className="absolute -left-2 bottom-2 h-3 w-2 bg-zinc-100 [clip-path:polygon(100%_0,0_50%,100%_100%)]" />
        {tip}
      </p>
    </div>
  );
}

/** Abertura da home como tela de pausa: menu à esquerda, arquivo salvo e nível à direita, e o Cris. */
export function PauseScreen() {
  const list = useList();
  const deals = useWishlistDeals();
  const items = list ? Object.values(list) : [];
  const choice = pick(items);
  return (
    <section className="mt-6 grid gap-8 md:grid-cols-[17rem_minmax(0,1fr)] md:gap-10">
      <div>
        <p className="font-pixel text-xs text-zinc-400">Pausado</p>
        <PauseMenu continueHref={choice ? `/jogo/${choice.item.slug}` : "/minha-lista"} />
        <CrisTip choice={choice} deals={deals ? Object.keys(deals).length : 0} />
      </div>
      <div className="relative self-start">
        <div aria-hidden="true" className="absolute inset-0 translate-x-2 translate-y-2 bg-black/50" />
        <div className="relative border-[3px] border-cyan-400 bg-zinc-900 p-4 sm:p-6">
          {list !== null && <LevelHud level={playerLevel(items)} />}
          {choice ? <SaveFile key={choice.item.slug} choice={choice} /> : <Welcome />}
        </div>
      </div>
    </section>
  );
}
