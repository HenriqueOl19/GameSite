"use client";

import Image from "next/image";
import Link from "next/link";
import { PlayNow } from "./PlayNow";
import { useId, useState } from "react";
import { backlogOrder, LIST_STATUS_LABEL, moveInBacklog, removeFromList, saveToList, setTarget, useList, type ListItem, type ListStatus } from "@/lib/browser/lista";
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
import type { StorePrice } from "@/lib/precos/types";
import { RatingBadge } from "./GameCard";
import { Recommendations } from "./Recommendations";
import { ShareListButton } from "./ShareListButton";
import { SteamImport } from "./SteamImport";
import { formatSteamTime } from "@/lib/browser/steam";
import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { announceSaved } from "@/lib/browser/salvoAviso";

const STATUSES = Object.keys(LIST_STATUS_LABEL) as ListStatus[];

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
    <span className={`relative shrink-0 overflow-hidden border-2 border-zinc-950 bg-zinc-800 ${className}`}>
      {item.coverUrl && <Image src={item.coverUrl} alt="" fill sizes="96px" className="object-cover" />}
    </span>
  );
}

/** Seletor de situação e "Remover": os mesmos em toda linha. */
function ItemControls({ item }: { item: ListItem }) {
  const selectId = useId();
  return (
    <>
      <label htmlFor={selectId} className="sr-only">
        Situação de {item.name}
      </label>
      <select
        id={selectId}
        value={item.status}
        onChange={(e) => saveToList(item, e.target.value as ListStatus)}
        className="max-w-[9.5rem] border-2 border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-xs font-bold text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
      >
        {STATUSES.map((s) => (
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

/** Jogando: cartão com capa, horas, quanto falta e "Marcar como zerado". */
function PlayingCard({ item, time }: { item: ListItem; time?: number }) {
  const minutes = item.steamMinutes ?? 0;
  const platform = platformOf(item);
  const left = time !== undefined && !isEndless(time) && minutes > 0 ? time - minutes * 60 : null;
  return (
    <li className="panel flex gap-4 p-3.5 transition-colors hover:border-cyan-400 sm:p-4">
      <Cover item={item} className="h-[7.5rem] w-[5.6rem]" />
      <div className="min-w-0 flex-1">
        <Link href={`/jogo/${item.slug}`} className={`${NAME} text-lg leading-tight`}>
          {item.name}
        </Link>
        <p className="mt-0.5 text-sm text-zinc-400">
          {platform ? `${platform}, desde ${dayMonth(item.addedAt)}` : `Desde ${dayMonth(item.addedAt)}`}
        </p>
        {minutes > 0 && (
          <p className="mt-2 text-sm text-zinc-300">
            <strong className="text-white">{formatSteamTime(minutes)}</strong>
            {left !== null && (left >= 3600 ? `, cerca de ${formatHours(left)} para terminar a história` : ", quase no fim da história")}
          </p>
        )}
        {minutes > 0 && time !== undefined && !isEndless(time) && <ProgressBlocks minutes={minutes} seconds={time} />}
        <div className="mt-3 flex flex-wrap items-center gap-2">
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
          <ItemControls item={item} />
        </div>
      </div>
    </li>
  );
}

/** Quero jogar: linha da fila com posição, tempo para zerar, nota e as setas. */
type QueueSlot = { index: number; total: number; manual: boolean; time?: number };

function QueueRow({ item, slot }: { item: ListItem; slot: QueueSlot }) {
  const platform = platformOf(item);
  return (
    <li className="grid grid-cols-[1.75rem_2.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-2 py-2.5 hover:bg-zinc-800/60 md:grid-cols-[1.75rem_2.5rem_minmax(0,1fr)_7rem_4.5rem_3rem_auto]">
      <span className={`font-bold ${slot.index === 0 ? "text-cyan-400" : "text-zinc-400"}`}>{slot.index + 1}</span>
      <Cover item={item} className="h-[3.3rem] w-10" />
      <span className="min-w-0">
        <Link href={`/jogo/${item.slug}`} className={NAME}>
          {item.name}
        </Link>
        {slot.manual && slot.index === 0 && <span className="bg-brand-gradient ml-2 px-1.5 py-px text-[11px] font-bold text-zinc-950">Próximo</span>}
        <span className="block text-xs text-zinc-400 md:hidden">{platform}</span>
      </span>
      <span className="hidden text-sm text-zinc-300 md:block">{platform}</span>
      <span className="col-start-3 text-sm md:col-start-auto md:text-right">
        {slot.time !== undefined &&
          (isEndless(slot.time) ? (
            <span aria-label={`Tempo para zerar: mais de ${ENDLESS_HOURS} horas`} title={`Mais de ${ENDLESS_HOURS} horas`} className="font-bold text-cyan-400">
              ∞
            </span>
          ) : (
            <span title="Tempo médio para zerar a história" className="text-zinc-300">
              ~{formatHours(slot.time)}
            </span>
          ))}
      </span>
      <span className="hidden text-right font-bold md:block">{item.rating === null ? "" : Math.round(item.rating)}</span>
      <span className="col-span-3 flex flex-wrap items-center gap-1.5 md:col-span-1 md:justify-end">
        <button
          type="button"
          onClick={() => {
            saveToList(item, "jogando");
            announceSaved(item.name, "jogando");
          }}
          aria-label={`Começar a jogar ${item.name}`}
          className={ACT}
        >
          Começar
        </button>
        {slot.manual && (
          <>
            <button type="button" aria-label={`Subir ${item.name}`} disabled={slot.index === 0} onClick={() => moveInBacklog(item.slug, -1)} className={ACT}>
              <span aria-hidden="true">↑</span>
            </button>
            <button type="button" aria-label={`Descer ${item.name}`} disabled={slot.index === slot.total - 1} onClick={() => moveInBacklog(item.slug, 1)} className={ACT}>
              <span aria-hidden="true">↓</span>
            </button>
          </>
        )}
        <ItemControls item={item} />
      </span>
    </li>
  );
}

/** Lista de desejos: linha com o preço de hoje e o aviso de preço. */
function WishRow({ item, wish }: { item: ListItem; wish: Wish }) {
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 px-2 py-3 hover:bg-zinc-800/60 md:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,18rem)_auto] md:items-center">
      <Cover item={item} className="h-[3.3rem] w-10" />
      <span className="min-w-0">
        <Link href={`/jogo/${item.slug}`} className={NAME}>
          {item.name}
        </Link>
        <span className="block text-xs text-zinc-400">{platformOf(item)}</span>
      </span>
      <div className="col-span-2 md:col-span-1">
        <WishPrice prices={wish.prices ? (wish.prices[item.slug] ?? []) : undefined} alert={wish.deals?.[item.slug]} lowest={wish.lowest?.has(item.slug)} />
        <TargetField item={item} />
      </div>
      <span className="col-span-2 flex flex-wrap items-center gap-1.5 md:col-span-1 md:justify-end">
        <ItemControls item={item} />
      </span>
    </li>
  );
}

/** Zerei: linha com plataforma, horas e o convite para avaliar. */
function FinishedRow({ item }: { item: ListItem }) {
  const minutes = item.steamMinutes ?? 0;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-2 py-2.5 hover:bg-zinc-800/60 md:grid-cols-[minmax(0,1fr)_8rem_8rem_auto]">
      <span className="min-w-0">
        <Link href={`/jogo/${item.slug}`} className={NAME}>
          {item.name}
        </Link>
        <RatingBadge rating={item.rating} className="ml-2 align-middle" />
      </span>
      <span className="hidden text-sm text-zinc-300 md:block">{platformOf(item)}</span>
      <span className="text-sm text-zinc-300">{minutes > 0 ? formatSteamTime(minutes) : ""}</span>
      <span className="col-span-2 flex flex-wrap items-center gap-1.5 md:col-span-1 md:justify-end">
        <Link href={`/jogo/${item.slug}#avaliacoes`} aria-label={`Avaliar ${item.name}`} className="text-sm font-bold text-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300">
          Avaliar
        </Link>
        <ItemControls item={item} />
      </span>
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

type SectionCopy = { title: string; subtitle: string; empty: string; tab?: string };

const SECTIONS: Record<ListStatus, SectionCopy> = {
  jogando: { title: "Jogando agora", subtitle: "Marque como zerado quando terminar.", empty: "Nenhum jogo em andamento." },
  quero: { title: "Quero jogar", subtitle: "O primeiro da fila é o próximo.", empty: "Nada na fila. Use o ♡ nos jogos para salvar." },
  desejo: {
    title: "Lista de desejos",
    subtitle: "A gente avisa quando cair abaixo do seu preço.",
    empty: "Nenhum jogo na lista de desejos. No ♡ de um jogo, escolha \"Lista de desejos\".",
    tab: "!bg-violet-500 !text-white",
  },
  zerei: { title: "Zerei", subtitle: "Separados pelo mês em que você zerou.", empty: "Nenhum jogo zerado ainda." },
};
const SECTION_ORDER: ListStatus[] = ["jogando", "quero", "desejo", "zerei"];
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

const ROWS = "mt-3 divide-y-2 divide-zinc-800 border-y-2 border-zinc-800";

function ListSection({ status, items: raw, baseId, wish }: { status: ListStatus; items: ListItem[]; baseId: string; wish?: Wish }) {
  const s = SECTIONS[status];
  const headingId = `${baseId}-h-${status}`;
  const backlog = status === "quero";
  const [sort, setSort] = useState<BacklogSort>("minha");
  const times = useTimesToBeat(backlog || status === "jogando" ? raw.map((i) => i.id) : []);
  const items = backlog ? sortBacklog(raw, sort, times) : raw;

  let content;
  if (items.length === 0) {
    content = <p className="mt-3 border-2 border-dashed border-zinc-700 p-4 text-sm text-zinc-400">{s.empty}</p>;
  } else if (status === "jogando") {
    content = (
      <ul className="mt-3 grid gap-4 md:grid-cols-2">
        {items.map((item) => (
          <PlayingCard key={item.slug} item={item} time={times[item.id]} />
        ))}
      </ul>
    );
  } else if (backlog) {
    content = (
      <ul className={ROWS}>
        {items.map((item, index) => (
          <QueueRow key={item.slug} item={item} slot={{ index, total: items.length, manual: sort === "minha", time: times[item.id] }} />
        ))}
      </ul>
    );
  } else if (status === "desejo") {
    content = (
      <ul className={ROWS}>
        {items.map((item) => (
          <WishRow key={item.slug} item={item} wish={wish ?? { prices: null, deals: null }} />
        ))}
      </ul>
    );
  } else {
    content = byMonth(items).map((g) => (
      <div key={g.label} className="mt-4">
        <h3 className="text-sm font-bold text-cyan-400">{g.label}</h3>
        <ul className={ROWS.replace("mt-3", "mt-1")}>
          {g.items.map((item) => (
            <FinishedRow key={item.slug} item={item} />
          ))}
        </ul>
      </div>
    ));
  }

  return (
    <section id={`lista-${status}`} aria-labelledby={headingId} className="scroll-mt-24">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 id={headingId} className={`tab ${s.tab ?? ""}`}>
          {s.title}
        </h2>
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
      {content}
    </section>
  );
}

const SUMMARY_WORD: Record<ListStatus, [string, string]> = {
  jogando: ["jogando", "jogando"],
  quero: ["na fila", "na fila"],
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

  const note = <p className="mt-12 text-xs text-zinc-500">A lista fica salva neste navegador. Entre com o Google para ter a mesma lista em outro aparelho.</p>;

  if (list === null) return <ListSkeleton />;

  const items = Object.values(list).sort((a, b) => b.addedAt - a.addedAt);
  if (items.length === 0) {
    return (
      <>
        <div className="mt-8 border-2 border-dashed border-zinc-700 p-8 text-center">
          <p className="text-zinc-300">Sua lista está vazia. Use o ♡ nos jogos para salvar, ou traga sua biblioteca da Steam.</p>
          <div className="mt-4 flex justify-center">
            <SteamImport />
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

  const byStatus = (st: ListStatus) => items.filter((i) => i.status === st);
  const parts = SECTION_ORDER.map((st) => {
    const n = byStatus(st).length;
    return { st, n, text: `${n} ${SUMMARY_WORD[st][n === 1 ? 0 : 1]}` };
  });

  return (
    <>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b-[3px] border-cyan-400 pb-4">
        <nav aria-label="Resumo da lista">
          <p className="text-lg text-zinc-200">
            {plural(items.length)}:{" "}
            {parts.map((p, i) => (
              <span key={p.st}>
                <a href={`#lista-${p.st}`} className="font-bold text-white underline decoration-zinc-600 underline-offset-4 hover:decoration-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-300">
                  {p.text}
                </a>
                {i < parts.length - 2 ? ", " : i === parts.length - 2 ? " e " : "."}
              </span>
            ))}
          </p>
        </nav>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/minha-lista/retrospectiva" className={TOP_LINK}>
            Minha retrospectiva
          </Link>
          <Link href="/minha-lista/conquistas" className={TOP_LINK}>
            Conquistas
          </Link>
          <SteamImport />
          <ShareListButton items={items} />
        </div>
      </div>
      <PlayNow items={items} />
      <div className="mt-10 space-y-12">
        {SECTION_ORDER.map((st) => (
          <ListSection key={st} status={st} items={byStatus(st)} baseId={baseId} wish={st === "desejo" ? { prices, deals, lowest } : undefined} />
        ))}
      </div>
      <Recommendations slugs={items.map((i) => i.slug)} />
      {note}
    </>
  );
}
