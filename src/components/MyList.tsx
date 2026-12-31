"use client";

import { allowedStatuses, isUnreleased } from "@/lib/catalog/lancamento";
import Image from "next/image";
import Link from "next/link";
import { PlayNow } from "./PlayNow";
import { useId, useState, type ReactNode } from "react";
import { backlogOrder, isWant, LIST_STATUS_LABEL, MENU_STATUSES, moveInBacklog, removeFromList, saveToList, saveWant, setPurchased, setTarget, useList, type ListItem, type ListStatus } from "@/lib/browser/lista";
import { useTimesToBeat } from "@/lib/browser/tempos";
import { ENDLESS_HOURS, formatHours, isEndless } from "@/lib/catalog/ficha";
import {
  lowestPrice,
  useWishlistDeals,
  useWishlistPrices,
  type WishlistAlert,
  type WishlistDeals,
  type WishlistPrices,
} from "@/lib/browser/promocoesDesejos";
import { useLowestNow } from "@/lib/browser/historicoPrecos";
import { formatBRL, parseBRL } from "@/lib/precos/formato";
import { queueSummary, wishlistTotal } from "@/lib/lista/resumo";
import type { StorePrice } from "@/lib/precos/types";
import { RatingBadge } from "./GameCard";
import { ShelfRoulette } from "./ShelfRoulette";
import { Recommendations } from "./Recommendations";
import { ShareListButton } from "./ShareListButton";
import { PlayerCardButton } from "./PlayerCardButton";
import { SteamImport } from "./SteamImport";
import { formatSteamTime } from "@/lib/browser/steam";
import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { announceSaved } from "@/lib/browser/salvoAviso";
import { useConta } from "@/lib/browser/conta";
import { CartridgeIcon, PriceTagIcon } from "./icons";


function ListSkeleton() {
  return (
    <div role="status" aria-label="Carregando sua lista" className="mt-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="h-28 animate-pulse rounded-sm bg-zinc-800/70 motion-reduce:animate-none" />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((n) => (
          <div key={n} className="aspect-[3/4] animate-pulse rounded-xl bg-zinc-800/70 motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  );
}

type Wish = { prices: WishlistPrices | null; deals: WishlistDeals | null; lowest?: Set<string> };

/** Preço de hoje de um jogo da lista de desejos; destacado quando há aviso. */
function WishPrice({ prices, alert, lowest }: { prices: StorePrice[] | undefined; alert: WishlistAlert | undefined; lowest?: boolean }) {
  if (prices === undefined) {
    return <span aria-hidden="true" className="mt-2 block h-8 animate-pulse rounded-lg bg-zinc-800/70 motion-reduce:animate-none" />;
  }
  const shown = alert?.price ?? lowestPrice(prices);
  if (!shown) return <p className="mt-2 text-xs text-zinc-500">Sem informação de preço</p>;
  return (
    <div className={`mt-2 rounded-lg px-2 py-1.5 text-xs ${alert ? "bg-rose-500/10 text-rose-50 ring-1 ring-rose-400/30" : "bg-white/[0.04] text-zinc-300"}`}>
      {alert?.reason === "alvo" && <p className="mb-1 font-bold text-rose-200">No seu preço!</p>}
      {lowest && <p className="mb-1 inline-block rounded-full bg-cyan-400/15 px-2 py-0.5 text-[11px] font-bold text-cyan-200">Menor preço em 90 dias</p>}
      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {shown.discountPercent > 0 && (
          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[11px] font-bold text-emerald-300">-{shown.discountPercent}%</span>
        )}
        <span>
          Hoje: <span className="font-bold text-white">{shown.free ? "Grátis" : formatBRL(shown.final)}</span> na {shown.label}
        </span>
        {shown.discountPercent > 0 && (
          <s className="text-zinc-500">
            <span className="sr-only">antes </span>
            {formatBRL(shown.initial)}
          </s>
        )}
      </p>
    </div>
  );
}

/** "Avisar abaixo de (R$)": salva ao sair do campo ou com Enter; vazio apaga. */
function TargetField({ item }: { item: ListItem }) {
  const id = useId();
  const [error, setError] = useState(false);
  const [value, setValue] = useState(item.target ? (item.target / 100).toFixed(2).replace(".", ",") : "");
  const save = (value: string) => {
    const cents = parseBRL(value);
    if (cents === undefined) {
      setError(true);
      return;
    }
    setError(false);
    if (cents !== (item.target ?? null)) setTarget(item.slug, cents);
  };
  return (
    <div className="mt-2">
      <label htmlFor={id} className="sr-only">
        Avisar abaixo de (R$) para {item.name}
      </label>
      <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-2 focus-within:outline-2 focus-within:outline-cyan-300">
        <span aria-hidden="true" className="shrink-0 text-[11px] text-zinc-400">
          Avisar abaixo de R$
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          placeholder="—"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={error || undefined}
          aria-describedby={error ? `${id}-erro` : undefined}
          onBlur={(e) => save(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save(e.currentTarget.value);
          }}
          className="min-w-0 flex-1 bg-transparent py-1.5 text-xs font-semibold text-white outline-none"
        />
      </div>
      {error && (
        <p id={`${id}-erro`} className="mt-1 text-[11px] text-rose-300">
          Digite um valor, como 49,90
        </p>
      )}
    </div>
  );
}

const monthYear = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });
const dayMonth = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: "America/Sao_Paulo" });
const SEGMENTS = 10;
const ACT =
  "pixel-corners bg-zinc-800 px-2.5 py-1 text-xs font-bold text-zinc-100 transition-colors hover:bg-zinc-700 disabled:opacity-30 disabled:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-cyan-300";
const ACT_MAIN =
  "bg-brand-gradient pixel-corners px-2.5 py-1 text-xs font-bold text-zinc-950 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";
const NAME = "font-bold text-white hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300";
const platformOf = (item: ListItem) => (item.platformFamilies[0] ? PLATFORM_LABEL[item.platformFamilies[0]] : null);

/** Barra em blocos (como de jogo): quanto da história já foi, pelas horas da Steam. */
function ProgressBlocks({ minutes, seconds }: { minutes: number; seconds: number }) {
  const ratio = Math.min(1, (minutes * 60) / seconds);
  const filled = Math.round(ratio * SEGMENTS);
  return (
    <span role="img" aria-label={`Cerca de ${Math.round(ratio * 100)}% da história, pelo tempo jogado na Steam`} className="mt-1.5 flex gap-[3px]">
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <span key={i} className={`h-2 w-3.5 ${i < filled ? "bg-cyan-400" : "bg-zinc-700"}`} />
      ))}
    </span>
  );
}

function Cover({ item, className }: { item: ListItem; className: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden border-2 border-zinc-950 bg-zinc-800 ${className}`}>
      {item.coverUrl && <Image src={item.coverUrl} alt="" fill sizes="96px" className="object-cover" />}
    </span>
  );
}

/** Etiqueta de loja pendurada na capa, com o menor preço de hoje: jogo que falta comprar (na vitrine). */
function PriceTag({ wish, item }: { wish: Wish; item: ListItem }) {
  const prices = wish.prices ? (wish.prices[item.slug] ?? []) : undefined;
  const best = prices ? (wish.deals?.[item.slug]?.price ?? lowestPrice(prices)) : null;
  const text = prices === undefined ? "…" : !best ? "R$ ?" : best.free ? "Grátis" : formatBRL(best.final).replace(/,00$/, "");
  return (
    <span data-testid="etiqueta-preco" aria-hidden="true" className="pointer-events-none absolute -bottom-2 -left-2 z-10 flex -rotate-6 items-center">
      <span className="relative bg-amber-300 py-0.5 pl-3 pr-1.5 text-[11px] font-extrabold tabular-nums text-zinc-950 shadow-[2px_2px_0_0_#0d1230] [clip-path:polygon(8px_0,100%_0,100%_100%,8px_100%,0_50%)]">
        <span className="absolute left-[5px] top-1/2 h-1 w-1 -translate-y-1/2 rounded-full bg-zinc-950/70" />
        {text}
      </span>
    </span>
  );
}

/** Cartucho encaixado na capa: jogo comprado, na estante. Clicar desfaz a compra. */
function CartridgeBadge({ item }: { item: ListItem }) {
  return (
    <button
      type="button"
      onClick={() => setPurchased(item.slug, false)}
      aria-label={`${item.name} está na estante: desmarcar compra`}
      title="Na estante (comprado). Clique para desmarcar."
      className="absolute -bottom-2 -right-2 z-10 grid h-7 w-7 place-items-center rounded-full border-2 border-zinc-950 bg-emerald-400 text-zinc-950 shadow-[2px_2px_0_0_#0d1230] hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
    >
      <CartridgeIcon filled className="h-4 w-4" />
    </button>
  );
}

/** Seletor de situação e "Remover": os mesmos em toda linha. */
function ItemControls({ item }: { item: ListItem }) {
  const selectId = useId();
  const allowed = allowedStatuses(item);
  return (
    <>
      <label htmlFor={selectId} className="sr-only">
        Situação de {item.name}
      </label>
      <select
        id={selectId}
        value={isWant(item.status) ? "quero" : item.status}
        onChange={(e) => {
          // "Quero jogar" decide entre vitrine e estante (quem já jogou, já tem o jogo).
          const next = e.target.value as ListStatus;
          if (next === "quero") saveWant(item);
          else saveToList(item, next);
        }}
        className="max-w-[9.5rem] border-2 border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-xs font-bold text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
      >
        {MENU_STATUSES.filter((s) => allowed.includes(s) || s === item.status).map((s) => (
          <option key={s} value={s}>
            {LIST_STATUS_LABEL[s]}
          </option>
        ))}
      </select>
      <button type="button" onClick={() => removeFromList(item.slug)} aria-label={`Remover ${item.name} da lista`} className={`${ACT} hover:text-rose-200`}>
        Remover
      </button>
    </>
  );
}

/** Posição no "Quero jogar": selo "Próximo", tempo para zerar e as setas. */
type QueueSlot = { index: number; total: number; manual: boolean; time?: number };

function QueueBar({ item, slot }: { item: ListItem; slot: QueueSlot }) {
  return (
    <div className="mt-2 flex items-center gap-2">
      {slot.manual && slot.index === 0 && <span className="bg-brand-gradient px-1.5 py-px text-[11px] font-bold text-zinc-950">Próximo</span>}
      {slot.time !== undefined &&
        (isEndless(slot.time) ? (
          <span aria-label={`Tempo para zerar: mais de ${ENDLESS_HOURS} horas`} title={`Mais de ${ENDLESS_HOURS} horas`} className="font-bold text-cyan-400">
            ∞
          </span>
        ) : (
          <span title="Tempo médio para zerar a história" className="text-xs font-bold text-zinc-300">
            ~{formatHours(slot.time)}
          </span>
        ))}
      {slot.manual && (
        <span className="ml-auto flex gap-1">
          <button type="button" aria-label={`Subir ${item.name}`} disabled={slot.index === 0} onClick={() => moveInBacklog(item.slug, -1)} className={ACT}>
            <span aria-hidden="true">↑</span>
          </button>
          <button type="button" aria-label={`Descer ${item.name}`} disabled={slot.index === slot.total - 1} onClick={() => moveInBacklog(item.slug, 1)} className={ACT}>
            <span aria-hidden="true">↓</span>
          </button>
        </span>
      )}
    </div>
  );
}

/** Horas da Steam e quanto falta da história, com a barra em blocos. */
function SteamProgress({ item, time }: { item: ListItem; time?: number }) {
  const minutes = item.steamMinutes ?? 0;
  if (minutes <= 0) return null;
  const known = time !== undefined && !isEndless(time);
  const left = known ? time - minutes * 60 : null;
  return (
    <>
      <p className="mt-1.5 text-xs text-zinc-300">
        <strong className="text-white">{formatSteamTime(minutes)}</strong>
        {left !== null && (left >= 3600 ? `, faltam uns ${formatHours(left)}` : ", quase no fim da história")}
      </p>
      {known && <ProgressBlocks minutes={minutes} seconds={time} />}
    </>
  );
}

/**
 * Um jogo como arquivo salvo: número, capa, nome e o cursor ▶ (fixo no primeiro).
 * O nome cobre o cartão todo; botões e campos ficam por cima.
 */
function SaveSlot({ item, index, time, queue, wish }: { item: ListItem; index: number; time?: number; queue?: QueueSlot; wish?: Wish }) {
  const platform = platformOf(item);
  const first = index === 0;
  const cursor = first
    ? "opacity-100 animate-cursor"
    : "opacity-0 group-hover/slot:opacity-100 group-hover/slot:animate-cursor group-focus-within/slot:opacity-100 group-focus-within/slot:animate-cursor";
  const meta =
    item.status === "jogando"
      ? platform
        ? `${platform}, desde ${dayMonth(item.addedAt)}`
        : `Desde ${dayMonth(item.addedAt)}`
      : (platform ?? `Salvo em ${dayMonth(item.addedAt)}`);
  return (
    <li
      className={`group/slot relative flex flex-col border-2 bg-zinc-900 p-3 pl-8 shadow-[4px_4px_0_0_#0d1230] transition-colors hover:border-cyan-400 focus-within:border-cyan-400 ${first ? "border-cyan-400/80" : "border-zinc-800"}`}
    >
      <span aria-hidden="true" className={`absolute left-2.5 top-[2.9rem] text-sm text-cyan-400 before:content-['▶'] ${cursor}`} />
      <div className="flex gap-3">
        <span className="relative block shrink-0">
          <Cover item={item} className="h-[5.5rem] w-16" />
          {item.status === "desejo" && wish && <PriceTag wish={wish} item={item} />}
          {item.status === "quero" && <CartridgeBadge item={item} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-cyan-300">
            <span className="font-pixel">Arquivo</span> <span className="font-bold">{String(index + 1).padStart(2, "0")}</span>
          </p>
          <div className="mt-0.5 flex items-start justify-between gap-2">
            <Link
              href={`/jogo/${item.slug}`}
              className="line-clamp-2 font-bold leading-tight text-white outline-none after:absolute after:inset-0 focus-visible:underline focus-visible:decoration-cyan-300 focus-visible:decoration-2"
            >
              {item.name}
            </Link>
            <RatingBadge rating={item.rating} className="shrink-0" />
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">{meta}</p>
          {item.status === "jogando" && <SteamProgress item={item} time={time} />}
        </div>
      </div>
      <div className="relative z-10 mt-auto">
        {queue && <QueueBar item={item} slot={queue} />}
        {wish && (
          <>
            <WishPrice prices={wish.prices ? (wish.prices[item.slug] ?? []) : undefined} alert={wish.deals?.[item.slug]} lowest={wish.lowest?.has(item.slug)} />
            <TargetField item={item} />
          </>
        )}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {item.status === "jogando" && (
            <button
              type="button"
              onClick={() => {
                saveToList(item, "zerei");
                announceSaved(item.name, "zerei");
              }}
              aria-label={`Marcar ${item.name} como zerado`}
              className={ACT_MAIN}
            >
              Marcar como zerado
            </button>
          )}
          {item.status === "jogando" && (
            <button type="button" onClick={() => saveToList(item, "pausado")} aria-label={`Pausar ${item.name}`} className={ACT}>
              Pausar
            </button>
          )}
          {item.status === "pausado" && (
            <button
              type="button"
              onClick={() => {
                saveToList(item, "jogando");
                announceSaved(item.name, "jogando");
              }}
              aria-label={`Retomar ${item.name}`}
              className={ACT_MAIN}
            >
              Retomar
            </button>
          )}
          {item.status === "desejo" && (
            <button type="button" onClick={() => setPurchased(item.slug, true)} aria-label={`Marcar ${item.name} como comprado`} className={`${ACT_MAIN} flex items-center gap-1`}>
              <PriceTagIcon className="h-3.5 w-3.5" />
              Comprei
            </button>
          )}
          {item.status === "quero" && !isUnreleased(item) && (
            <button
              type="button"
              onClick={() => {
                saveToList(item, "jogando");
                announceSaved(item.name, "jogando");
              }}
              aria-label={`Começar a jogar ${item.name}`}
              className={ACT_MAIN}
            >
              Começar
            </button>
          )}
          <ItemControls item={item} />
        </div>
      </div>
    </li>
  );
}

/** Zerei: arquivo pequeno, 100% concluído, com o convite para avaliar. */
function FinishedSlot({ item }: { item: ListItem }) {
  const minutes = item.steamMinutes ?? 0;
  const platform = platformOf(item);
  return (
    <li className="flex gap-3 border-2 border-zinc-800 bg-zinc-900 p-2.5 transition-colors hover:border-cyan-400 focus-within:border-cyan-400">
      <Cover item={item} className="h-[3.6rem] w-10" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/jogo/${item.slug}`} className={`${NAME} line-clamp-1 text-sm`}>
            {item.name}
          </Link>
          <RatingBadge rating={item.rating} className="shrink-0" />
        </div>
        <p className="text-xs text-zinc-400">
          <span className="font-pixel text-violet-400">100% concluído</span>
          {platform && `, ${platform}`}
          {minutes > 0 && `, ${formatSteamTime(minutes)}`}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <Link
            href={`/jogo/${item.slug}#avaliacoes`}
            aria-label={`Avaliar ${item.name}`}
            className="mr-1 text-xs font-bold text-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            Avaliar
          </Link>
          <ItemControls item={item} />
        </div>
      </div>
    </li>
  );
}

/** Zerados por mês, do mais recente; sem data, no fim. */
function byMonth(items: ListItem[]): { label: string; items: ListItem[] }[] {
  const sorted = [...items].sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0));
  const groups: { label: string; items: ListItem[] }[] = [];
  for (const item of sorted) {
    const label = item.finishedAt ? monthYear(item.finishedAt) : "Sem data";
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

type SectionCopy = {
  title: string;
  subtitle: string;
  empty: string;
  icon: ReactNode;
  /** Cor do ícone e do rótulo da seção. */
  chip: string;
  tab: string;
};

const ICON = "h-5 w-5";
const SECTIONS: Record<ListStatus, SectionCopy> = {
  jogando: {
    title: "Jogando agora",
    subtitle: "O que está rolando no seu controle.",
    empty: "Nenhum jogo em andamento.",
    icon: (
      <svg viewBox="0 0 24 24" className={ICON} fill="currentColor" aria-hidden="true">
        <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
      </svg>
    ),
    chip: "bg-emerald-400 text-zinc-950",
    tab: "!bg-emerald-400",
  },
  pausado: {
    title: "Pausados",
    subtitle: "Ficaram para depois enquanto você joga outro. Retome quando quiser.",
    empty: "Nenhum jogo pausado.",
    icon: (
      <svg viewBox="0 0 24 24" className={ICON} fill="currentColor" aria-hidden="true">
        <path d="M7 4.5h3.5v15H7a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Zm6.5 0H17a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-3.5v-15Z" />
      </svg>
    ),
    chip: "bg-orange-300 text-zinc-950",
    tab: "!bg-orange-300",
  },
  quero: {
    title: "Na estante",
    subtitle: "Já é seu, falta jogar. O primeiro da fila é o próximo.",
    empty: "",
    icon: <CartridgeIcon filled className={ICON} />,
    chip: "bg-emerald-400 text-zinc-950",
    tab: "",
  },
  desejo: {
    title: "Na vitrine",
    subtitle: "Falta comprar. A gente avisa quando entrar em promoção ou chegar no seu preço.",
    empty: "",
    icon: <PriceTagIcon className={ICON} />,
    chip: "bg-amber-300 text-zinc-950",
    tab: "",
  },
  zerei: {
    title: "Zerei",
    subtitle: "Missão cumprida, separada pelo mês em que você zerou.",
    empty: "Nenhum jogo zerado ainda.",
    icon: (
      <svg viewBox="0 0 24 24" className={ICON} fill="currentColor" aria-hidden="true">
        <path d="M7 3h10v2h3a1 1 0 0 1 1 1v2a5 5 0 0 1-4.4 4.96A5 5 0 0 1 13 15.9V18h3v3H8v-3h3v-2.1a5 5 0 0 1-3.6-2.94A5 5 0 0 1 3 8V6a1 1 0 0 1 1-1h3V3Zm10 4v3.83A3 3 0 0 0 19 8V7h-2ZM5 7v1a3 3 0 0 0 2 2.83V7H5Z" />
      </svg>
    ),
    chip: "bg-sky-300 text-zinc-950",
    tab: "!bg-sky-300",
  },
};
/** "Quero jogar": uma seção só, com a estante (quero) e a vitrine (desejo) dentro. */
const WANT_COPY: SectionCopy = {
  title: "Quero jogar",
  subtitle: "Na estante, os que já são seus; na vitrine, os que faltam comprar.",
  empty: "Nada aqui ainda. Use o ♡ nos jogos para salvar.",
  icon: (
    <svg viewBox="0 0 24 24" className={ICON} fill="currentColor" aria-hidden="true">
      <path d="M6 3.75A1.75 1.75 0 0 1 7.75 2h8.5A1.75 1.75 0 0 1 18 3.75v17.1a.75.75 0 0 1-1.18.61L12 18.06l-4.82 3.4A.75.75 0 0 1 6 20.85V3.75Z" />
    </svg>
  ),
  chip: "bg-cyan-400 text-zinc-950",
  tab: "",
};
const SECTION_ORDER: ListStatus[] = ["jogando", "pausado", "quero", "zerei"];
const copyOf = (st: ListStatus) => (st === "quero" ? WANT_COPY : SECTIONS[st]);
/** Âncoras dos grupos do Quero jogar. */
const SUB_ID: Partial<Record<ListStatus, string>> = { quero: "lista-estante", desejo: "lista-vitrine" };
/** Seções que só aparecem quando têm jogos (a maioria das listas não tem pausados). */
const ONLY_WHEN_FILLED: ListStatus[] = ["pausado"];
const plural = (n: number) => (n === 1 ? "1 jogo" : `${n} jogos`);

type BacklogSort = "minha" | "curtos" | "nota";
const BACKLOG_SORT_LABEL: Record<BacklogSort, string> = { minha: "Minha ordem", curtos: "Mais curtos primeiro", nota: "Mais bem avaliados" };

/** O "Quero jogar" na ordem escolhida: a da pessoa, mais curtos (sem tempo no fim) ou nota. */
function sortBacklog(items: ListItem[], sort: BacklogSort, times: Record<number, number>): ListItem[] {
  const ordered = backlogOrder(items);
  if (sort === "curtos") return [...ordered].sort((a, b) => (times[a.id] ?? Infinity) - (times[b.id] ?? Infinity));
  if (sort === "nota") return [...ordered].sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
  return ordered;
}

/** "Comprar tudo hoje: R$ X…" da lista de desejos; null sem nenhum preço. */
function wishSummary(items: ListItem[], prices: WishlistPrices): string | null {
  const t = wishlistTotal(items.map((i) => i.slug), prices);
  if (!t) return null;
  const savings = t.savings > 0 ? ` Economia de ${formatBRL(t.savings)} com as promoções.` : "";
  const missing = t.missing === 0 ? "" : t.missing === 1 ? " 1 jogo sem preço fica de fora." : ` ${t.missing} jogos sem preço ficam de fora.`;
  return `Comprar tudo hoje: ${formatBRL(t.total)}, na loja mais barata de cada jogo.${savings}${missing}`;
}

/** Uma seção da lista; `sub`: grupo dentro do Quero jogar (estante ou vitrine), com título menor. */
function ListSection({ status, items: raw, baseId, wish, sub = false }: { status: ListStatus; items: ListItem[]; baseId: string; wish?: Wish; sub?: boolean }) {
  const s = SECTIONS[status];
  const headingId = `${baseId}-h-${status}`;
  const Heading = sub ? "h3" : "h2";
  const backlog = status === "quero";
  const [sort, setSort] = useState<BacklogSort>("minha");
  const times = useTimesToBeat(backlog || status === "jogando" ? raw.map((i) => i.id) : []);
  const items = backlog ? sortBacklog(raw, sort, times) : raw;
  const summary = items.length < 2 ? null : backlog ? (queueSummary(raw.map((i) => i.id), times)?.text ?? null) : status === "desejo" && wish?.prices ? wishSummary(raw, wish.prices) : null;

  let content;
  if (items.length === 0) {
    content = <p className="mt-3 border-2 border-dashed border-zinc-700 p-4 text-sm text-zinc-400">{s.empty}</p>;
  } else if (status === "zerei") {
    content = byMonth(items).map((g) => (
      <div key={g.label} className="mt-4">
        <h3 className="text-sm font-bold text-cyan-400">{g.label}</h3>
        <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {g.items.map((item) => (
            <FinishedSlot key={item.slug} item={item} />
          ))}
        </ul>
      </div>
    ));
  } else {
    content = (
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, index) => (
          <SaveSlot
            key={item.slug}
            item={item}
            index={index}
            time={times[item.id]}
            queue={backlog ? { index, total: items.length, manual: sort === "minha", time: times[item.id] } : undefined}
            wish={status === "desejo" ? (wish ?? { prices: null, deals: null }) : undefined}
          />
        ))}
      </ul>
    );
  }

  return (
    <section id={sub ? SUB_ID[status] : `lista-${status}`} aria-labelledby={headingId} className={`scroll-mt-24 ${sub ? "border-l-2 border-zinc-800 pl-4" : ""}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className={`grid place-items-center ${sub ? "h-7 w-7" : "h-8 w-8"} ${s.chip}`}>{s.icon}</span>
        <Heading id={headingId} className={sub ? "font-menu text-lg font-semibold text-white" : `tab ${s.tab}`}>
          {s.title}
        </Heading>
        <span className="text-sm font-bold text-zinc-300">{plural(items.length)}</span>
        <span className="text-sm text-zinc-400">{s.subtitle}</span>
        {backlog && raw.length > 1 && (
          <div className="ml-auto">
            <label htmlFor={`${baseId}-ordem`} className="sr-only">
              Ordenar Quero jogar
            </label>
            <select
              id={`${baseId}-ordem`}
              value={sort}
              onChange={(e) => setSort(e.target.value as BacklogSort)}
              className="border-2 border-zinc-800 bg-zinc-900 px-2 py-1 text-xs font-bold text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              {(Object.keys(BACKLOG_SORT_LABEL) as BacklogSort[]).map((k) => (
                <option key={k} value={k}>
                  {BACKLOG_SORT_LABEL[k]}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      {summary && <p className="mt-2 text-sm text-zinc-300">{summary}</p>}
      {status === "quero" && (
        <div className="mt-3 flex flex-wrap">
          <ShelfRoulette items={raw} />
        </div>
      )}
      {content}
    </section>
  );
}

/** "Quero jogar": a estante (comprados, na fila) e a vitrine (falta comprar), cada uma só quando tem jogos. */
function WantSection({ items, baseId, wish }: { items: ListItem[]; baseId: string; wish: Wish }) {
  const headingId = `${baseId}-h-quero-jogar`;
  const owned = items.filter((i) => i.status === "quero");
  const shelf = items.filter((i) => i.status === "desejo");
  return (
    <section id="lista-quero" aria-labelledby={headingId} className="scroll-mt-24">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className={`grid h-8 w-8 place-items-center ${WANT_COPY.chip}`}>{WANT_COPY.icon}</span>
        <h2 id={headingId} className="tab">
          {WANT_COPY.title}
        </h2>
        <span className="text-sm font-bold text-zinc-300">{plural(items.length)}</span>
        <span className="text-sm text-zinc-400">{WANT_COPY.subtitle}</span>
      </div>
      {items.length === 0 ? (
        <p className="mt-3 border-2 border-dashed border-zinc-700 p-4 text-sm text-zinc-400">{WANT_COPY.empty}</p>
      ) : (
        <div className="mt-6 space-y-10">
          {owned.length > 0 && <ListSection status="quero" items={owned} baseId={baseId} sub />}
          {shelf.length > 0 && <ListSection status="desejo" items={shelf} baseId={baseId} wish={wish} sub />}
        </div>
      )}
    </section>
  );
}

const SUMMARY_WORD: Record<ListStatus, [string, string]> = {
  jogando: ["jogando", "jogando"],
  pausado: ["pausado", "pausados"],
  quero: ["quero jogar", "quero jogar"],
  desejo: ["desejo", "desejos"],
  zerei: ["zerado", "zerados"],
};
const TOP_LINK = "text-sm font-bold text-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300";

/** Conteúdo da página Minha lista: lê o localStorage no navegador. */
export function MyList() {
  const list = useList();
  const deals = useWishlistDeals();
  const prices = useWishlistPrices();
  const lowest = useLowestNow(list ? Object.values(list).filter((i) => i.status === "desejo").map((i) => i.slug) : []);
  const baseId = useId().replace(/:/g, "");
  const conta = useConta();
  const signedIn = conta.status === "user";
  const tasteHref = conta.status === "user" && conta.user.handle ? `/u/${conta.user.handle}#perfil-gosto` : "/comecar?voltar=%2Fminha-lista";

  const note = <p className="mt-12 text-xs text-zinc-500">A lista fica salva neste navegador. Entre com o Google para ter a mesma lista em outro aparelho.</p>;

  if (list === null) return <ListSkeleton />;

  const items = Object.values(list).sort((a, b) => b.addedAt - a.addedAt);
  if (items.length === 0) {
    return (
      <>
        <div className="mt-8 border-2 border-dashed border-zinc-700 p-8 text-center">
          <p className="text-zinc-300">Sua lista está vazia. Use o ♡ nos jogos para salvar, ou traga sua biblioteca da Steam.</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
            <SteamImport />
            <Link href="/minha-lista/dados" className={TOP_LINK}>
              Importar de uma planilha
            </Link>
          </div>
          <Link
            href="/em-alta"
            className="bg-brand-gradient pixel-corners mt-4 inline-block px-5 py-2 text-sm font-bold text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            Ver jogos em alta
          </Link>
        </div>
        {note}
      </>
    );
  }

  // No resumo e nas seções, "Quero jogar" junta estante (quero) e vitrine (desejo).
  const byStatus = (st: ListStatus) => items.filter((i) => (st === "quero" ? isWant(i.status) : i.status === st));
  const shown = SECTION_ORDER.filter((st) => !ONLY_WHEN_FILLED.includes(st) || byStatus(st).length > 0);
  const parts = shown.map((st) => {
    const n = byStatus(st).length;
    return { st, n, text: `${n} ${SUMMARY_WORD[st][n === 1 ? 0 : 1]}` };
  });

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <p className="text-sm text-zinc-400">{plural(items.length)} salvos</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/minha-lista/retrospectiva" className={TOP_LINK}>
            Minha retrospectiva
          </Link>
          <Link href="/minha-lista/conquistas" className={TOP_LINK}>
            Conquistas
          </Link>
          <Link href="/minha-lista/tier-list" className={TOP_LINK}>
            Tier list
          </Link>
          <Link href="/minha-lista/ferias" className={TOP_LINK}>
            Calculadora de férias
          </Link>
          <Link href="/minha-lista/duelo" className={TOP_LINK}>
            Duelo de jogos
          </Link>
          <Link href="/minha-lista/dados" className={TOP_LINK}>
            Importar e baixar
          </Link>
          {signedIn && (
            <Link href={tasteHref} className={TOP_LINK}>
              Meu gosto
            </Link>
          )}
          <SteamImport />
          <PlayerCardButton items={items} />
          <ShareListButton items={items} />
        </div>
      </div>
      <nav aria-label="Resumo da lista" className="mt-5">
        <ul className={`grid grid-cols-2 gap-3 ${parts.length > 4 ? "sm:grid-cols-3 lg:grid-cols-5" : "sm:grid-cols-4"}`}>
          {parts.map((p) => {
            const sec = copyOf(p.st);
            return (
              <li key={p.st}>
                <a
                  href={`#lista-${p.st}`}
                  aria-label={p.text}
                  className={`panel flex items-center gap-3 p-3 transition-colors hover:border-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:p-4`}
                >
                  <span className={`grid h-9 w-9 shrink-0 place-items-center ${sec.chip}`}>{sec.icon}</span>
                  <span className="min-w-0">
                    <span className="block text-2xl font-bold leading-none text-white sm:text-3xl">{p.n}</span>
                    <span className="mt-1 block truncate text-xs font-bold text-zinc-300 sm:text-sm">{sec.title}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <PlayNow items={items} />
      <div className="mt-10 space-y-12">
        {shown.map((st) =>
          st === "quero" ? (
            <WantSection key={st} items={byStatus(st)} baseId={baseId} wish={{ prices, deals, lowest }} />
          ) : (
            <ListSection key={st} status={st} items={byStatus(st)} baseId={baseId} />
          ),
        )}
      </div>
      <Recommendations slugs={items.map((i) => i.slug)} />
      {note}
    </>
  );
}
