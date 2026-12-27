"use client";

import Image from "next/image";
import Link from "next/link";
import { PlayNow } from "./PlayNow";
import { useId, useState, type ReactNode } from "react";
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
import type { PlatformFamily } from "@/lib/catalog/types";

const STATUSES = Object.keys(LIST_STATUS_LABEL) as ListStatus[];

function ListSkeleton() {
  return (
    <div role="status" aria-label="Carregando sua lista" className="mt-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="h-28 animate-pulse rounded-2xl bg-zinc-800/70 motion-reduce:animate-none" />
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

/** Posição no "Quero jogar" (minha ordem): setas e selo "Próximo". */
type BacklogSlot = { index: number; total: number; manual: boolean; time?: number };

function BacklogBar({ item, slot }: { item: ListItem; slot: BacklogSlot }) {
  const arrow =
    "grid h-7 w-7 place-items-center rounded-lg border border-white/10 text-zinc-300 hover:border-white/30 hover:text-white disabled:opacity-30 disabled:hover:border-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300";
  return (
    <div className="mt-2 flex items-center gap-1.5">
      {slot.manual && slot.index === 0 && (
        <span className="bg-brand-gradient rounded-full px-2 py-0.5 text-[11px] font-bold text-zinc-950">Próximo</span>
      )}
      {slot.time !== undefined &&
        (isEndless(slot.time) ? (
          <span aria-label={`Tempo para zerar: mais de ${ENDLESS_HOURS} horas`} title={`Mais de ${ENDLESS_HOURS} horas`} className="text-brand-gradient text-base font-bold leading-none">
            ∞
          </span>
        ) : (
          <span title="Tempo médio para zerar a história" className="text-xs font-semibold text-zinc-300">
            ~{formatHours(slot.time)}
          </span>
        ))}
      {slot.manual && (
        <span className="ml-auto flex gap-1">
          <button type="button" aria-label={`Subir ${item.name}`} disabled={slot.index === 0} onClick={() => moveInBacklog(item.slug, -1)} className={arrow}>
            <span aria-hidden="true">↑</span>
          </button>
          <button type="button" aria-label={`Descer ${item.name}`} disabled={slot.index === slot.total - 1} onClick={() => moveInBacklog(item.slug, 1)} className={arrow}>
            <span aria-hidden="true">↓</span>
          </button>
        </span>
      )}
    </div>
  );
}

const monthYear = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });
const dayMonth = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: "America/Sao_Paulo" });
const SEGMENTS = 10;

/** Barra em blocos (como de jogo): quanto da história já foi, pelas horas da Steam. */
function ProgressBlocks({ minutes, seconds }: { minutes: number; seconds: number }) {
  const ratio = Math.min(1, (minutes * 60) / seconds);
  const filled = Math.round(ratio * SEGMENTS);
  return (
    <span role="img" aria-label={`Cerca de ${Math.round(ratio * 100)}% da história, pelo tempo jogado na Steam`} className="mt-1.5 flex gap-[3px]">
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <span key={i} className={`h-2 w-3 ${i < filled ? "bg-cyan-400" : "bg-zinc-700"}`} />
      ))}
    </span>
  );
}

/** A linha de situação do arquivo: quando foi salvo, zerado ou quanto jogou. */
function SlotMeta({ item, time }: { item: ListItem; time?: number }) {
  const steam = item.steamMinutes !== undefined && item.steamMinutes > 0 ? formatSteamTime(item.steamMinutes) : null;
  if (item.status === "zerei") {
    return (
      <>
        <span className="block text-xs text-zinc-400">{item.finishedAt ? `Zerado em ${monthYear(item.finishedAt)}` : "Zerado"}</span>
        <span className="font-pixel mt-0.5 block text-[11px] text-violet-400">100% concluído</span>
      </>
    );
  }
  return (
    <>
      <span className="block text-xs text-zinc-400">{steam ?? `Salvo em ${dayMonth(item.addedAt)}`}</span>
      {item.status === "jogando" && steam && time !== undefined && !isEndless(time) && <ProgressBlocks minutes={item.steamMinutes!} seconds={time} />}
    </>
  );
}

/** Um jogo da lista como arquivo salvo: capa, número, situação e o cursor ▶ (fixo no primeiro). */
function ListEntry({ item, index, wish, slot, time, as: Tag = "li" }: { item: ListItem; index: number; wish?: Wish; slot?: BacklogSlot; time?: number; as?: "li" | "div" }) {
  const selectId = useId();
  const cursor =
    index === 0 || Tag === "div"
      ? "opacity-100 animate-cursor"
      : "opacity-0 group-hover/slot:opacity-100 group-hover/slot:animate-cursor group-focus-within/slot:opacity-100 group-focus-within/slot:animate-cursor";
  return (
    <Tag
      className={`group/slot pixel-corners relative border-2 bg-zinc-900/70 p-3 pl-8 transition-colors hover:border-cyan-400 hover:bg-zinc-800/70 focus-within:border-cyan-400 ${index === 0 || Tag === "div" ? "border-cyan-400/70" : "border-zinc-800"}`}
    >
      <span aria-hidden="true" className={`font-pixel absolute left-2.5 top-[2.6rem] text-cyan-400 ${cursor}`}>
        ▶
      </span>
      <div className="flex gap-3">
        <span className="relative h-[5.5rem] w-16 shrink-0 overflow-hidden bg-zinc-800">
          {item.coverUrl ? (
            <Image src={item.coverUrl} alt="" fill sizes="64px" className="object-cover" />
          ) : (
            <span aria-hidden="true" className="grid h-full place-items-center text-2xl text-zinc-600">
              ?
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-pixel block text-[11px] text-cyan-300">Arquivo {String(index + 1).padStart(2, "0")}</span>
          <span className="mt-0.5 flex items-start justify-between gap-2">
            {/* O link cobre o arquivo todo (os controles ficam por cima); o nome dele é só o do jogo. */}
            <Link
              href={`/jogo/${item.slug}`}
              className="line-clamp-2 font-bold leading-tight text-white outline-none after:absolute after:inset-0 focus-visible:underline focus-visible:decoration-cyan-300 focus-visible:decoration-2"
            >
              {item.name}
            </Link>
            <RatingBadge rating={item.rating} className="shrink-0" />
          </span>
          <SlotMeta item={item} time={time} />
        </span>
      </div>
      <div className="relative z-10">
        {slot && <BacklogBar item={item} slot={slot} />}
        {wish && (
          <>
            <WishPrice prices={wish.prices ? (wish.prices[item.slug] ?? []) : undefined} alert={wish.deals?.[item.slug]} lowest={wish.lowest?.has(item.slug)} />
            <TargetField item={item} />
          </>
        )}
        <div className="mt-2.5 flex items-center gap-2">
          <label htmlFor={selectId} className="sr-only">
            Situação de {item.name}
          </label>
          <select
            id={selectId}
            value={item.status}
            onChange={(e) => saveToList(item, e.target.value as ListStatus)}
            className="min-w-0 flex-1 rounded-md border border-white/10 bg-zinc-950 px-2 py-1.5 text-xs font-semibold text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {LIST_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => removeFromList(item.slug)}
            aria-label={`Remover ${item.name} da lista`}
            className="rounded-md border border-white/10 px-2 py-1.5 text-xs font-semibold text-zinc-400 hover:border-rose-300/60 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            Remover
          </button>
        </div>
      </div>
    </Tag>
  );
}

/** Cores das lombadas: escuras, para o título claro se ler bem. */
const SPINE_COLORS = ["#8e2b2b", "#2f4f4f", "#3b3b6e", "#6b3fa0", "#a8432a", "#245e3b", "#1f4e79", "#7a5c1e", "#5c2a4a", "#3d3d3d"];
const SPINE_PLATFORM: Record<PlatformFamily, string> = { pc: "PC", playstation: "PS", xbox: "XBOX", nintendo: "NINT", mobile: "CEL" };

/** Cor, altura e largura fixas por jogo (pelo id), para a estante não mudar a cada visita. */
function spineLook(id: number) {
  const h = Math.abs(Math.imul(id, 2654435761)) >>> 0;
  return { color: SPINE_COLORS[h % SPINE_COLORS.length], height: 150 + (h % 35), width: 46 + ((h >>> 8) % 14) };
}

/** Uma lombada de caixa: título na vertical, plataforma embaixo, estrela nos zerados. Clicar puxa a caixa. */
function Spine({ item, selected, onSelect }: { item: ListItem; selected: boolean; onSelect: () => void }) {
  const look = spineLook(item.id);
  const platform = item.platformFamilies[0];
  return (
    <button
      type="button"
      aria-label={item.name}
      aria-pressed={selected}
      onClick={onSelect}
      style={{ backgroundColor: look.color, height: look.height, width: look.width }}
      className={`relative flex flex-col items-center justify-between overflow-hidden rounded-t-sm pt-2 text-[#fff4e0] shadow-[inset_-4px_0_0_rgb(0_0_0/0.25),inset_2px_0_0_rgb(255_255_255/0.12)] transition-transform duration-300 ease-[cubic-bezier(0.2,0.9,0.3,1.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 motion-reduce:transition-none ${
        selected ? "-translate-y-3 ring-2 ring-cyan-400" : "hover:-translate-y-2 hover:-rotate-1"
      }`}
    >
      {item.status === "zerei" && (
        <span aria-hidden="true" className="h-3 w-3 shrink-0 bg-cyan-300 [clip-path:polygon(50%_0,61%_35%,98%_35%,68%_57%,79%_91%,50%_70%,21%_91%,32%_57%,2%_35%,39%_35%)]" />
      )}
      <span aria-hidden="true" className="font-menu min-h-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap py-1 text-base font-semibold [writing-mode:vertical-rl]">
        {item.name}
      </span>
      <span aria-hidden="true" className="font-pixel block w-full shrink-0 bg-[#fff4e0]/90 py-0.5 text-center text-[8px] text-zinc-950">
        {platform ? SPINE_PLATFORM[platform] : "?"}
      </span>
    </button>
  );
}

/** Prateleira: as lombadas em fileiras de mesma altura, cada fileira sobre uma tábua. */
function Shelf({ title, items, selected, onSelect }: { title: string; items: ListItem[]; selected: string; onSelect: (slug: string) => void }) {
  return (
    <ul
      aria-label={`Estante: ${title}`}
      className="flex flex-wrap gap-x-1 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_200px,#9c6440_200px,#9c6440_203px,#7a4a2a_203px,#7a4a2a_216px)] px-3"
    >
      {items.map((item) => (
        <li key={item.slug} className="flex h-[216px] items-end pb-4">
          <Spine item={item} selected={item.slug === selected} onSelect={() => onSelect(item.slug)} />
        </li>
      ))}
    </ul>
  );
}

type SectionStyle = {
  title: string;
  subtitle: string;
  empty: string;
  icon: ReactNode;
  /** Cor do ícone, do brilho e da contagem. */
  chip: string;
  glow: string;
  bar: string;
};

const ICON = "h-5 w-5";
const SECTIONS: Record<ListStatus, SectionStyle> = {
  jogando: {
    title: "Jogando agora",
    subtitle: "O que está rolando no seu controle.",
    empty: "Nenhum jogo em andamento.",
    icon: (
      <svg viewBox="0 0 24 24" className={ICON} fill="currentColor" aria-hidden="true">
        <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
      </svg>
    ),
    chip: "bg-emerald-400/15 text-emerald-300 ring-emerald-400/30",
    glow: "from-emerald-500/20",
    bar: "from-emerald-400 to-cyan-400",
  },
  quero: {
    title: "Quero jogar",
    subtitle: "Já é seu, falta jogar.",
    empty: "Nada na fila. Use o ♡ nos jogos para salvar.",
    icon: (
      <svg viewBox="0 0 24 24" className={ICON} fill="currentColor" aria-hidden="true">
        <path d="M6 3.75A1.75 1.75 0 0 1 7.75 2h8.5A1.75 1.75 0 0 1 18 3.75v17.1a.75.75 0 0 1-1.18.61L12 18.06l-4.82 3.4A.75.75 0 0 1 6 20.85V3.75Z" />
      </svg>
    ),
    chip: "bg-violet-400/15 text-violet-300 ring-violet-400/30",
    glow: "from-violet-500/20",
    bar: "from-violet-400 to-fuchsia-400",
  },
  desejo: {
    title: "Lista de desejos",
    subtitle: "Quero comprar. A gente avisa aqui quando entrar em promoção.",
    empty: "Nenhum jogo na lista de desejos. No ♡ de um jogo, escolha \"Lista de desejos\".",
    icon: (
      <svg viewBox="0 0 24 24" className={ICON} fill="currentColor" aria-hidden="true">
        <path d="M9.5 2.5c1.2 0 2 .7 2.5 1.6.5-.9 1.3-1.6 2.5-1.6a2.75 2.75 0 0 1 2.4 4H20a1 1 0 0 1 1 1V10a1 1 0 0 1-1 1h-7V6.5h-2V11H4a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1h3.1a2.75 2.75 0 0 1 2.4-4Zm0 1.75a1 1 0 0 0 0 2h1.3c-.2-1.1-.6-2-1.3-2Zm5 0c-.7 0-1.1.9-1.3 2h1.3a1 1 0 0 0 0-2ZM4.5 12.5H11V21H6a1.5 1.5 0 0 1-1.5-1.5v-7Zm8.5 0h6.5v7A1.5 1.5 0 0 1 18 21h-5v-8.5Z" />
      </svg>
    ),
    chip: "bg-rose-400/15 text-rose-300 ring-rose-400/30",
    glow: "from-rose-500/20",
    bar: "from-rose-400 to-pink-400",
  },
  zerei: {
    title: "Zerei",
    subtitle: "Missão cumprida.",
    empty: "Nenhum jogo zerado ainda.",
    icon: (
      <svg viewBox="0 0 24 24" className={ICON} fill="currentColor" aria-hidden="true">
        <path d="M7 3h10v2h3a1 1 0 0 1 1 1v2a5 5 0 0 1-4.4 4.96A5 5 0 0 1 13 15.9V18h3v3H8v-3h3v-2.1a5 5 0 0 1-3.6-2.94A5 5 0 0 1 3 8V6a1 1 0 0 1 1-1h3V3Zm10 4v3.83A3 3 0 0 0 19 8V7h-2ZM5 7v1a3 3 0 0 0 2 2.83V7H5Z" />
      </svg>
    ),
    chip: "bg-amber-400/15 text-amber-300 ring-amber-400/30",
    glow: "from-amber-500/20",
    bar: "from-amber-400 to-orange-400",
  },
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

function ListSection({ status, items: raw, baseId, wish }: { status: ListStatus; items: ListItem[]; baseId: string; wish?: Wish }) {
  const s = SECTIONS[status];
  const headingId = `${baseId}-h-${status}`;
  const backlog = status === "quero";
  const [sort, setSort] = useState<BacklogSort>("minha");
  const times = useTimesToBeat(backlog || status === "jogando" ? raw.map((i) => i.id) : []);
  const items = backlog ? sortBacklog(raw, sort, times) : raw;
  const [chosen, setChosen] = useState<string | null>(null);
  const selectedIndex = Math.max(0, items.findIndex((i) => i.slug === chosen));
  const shelf = status !== "desejo";
  return (
    <section id={`lista-${status}`} aria-labelledby={headingId} className="scroll-mt-24">
      <div className="flex flex-wrap items-center gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ${s.chip}`}>{s.icon}</span>
        <div className="min-w-[12rem] flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 id={headingId} className="font-display text-2xl font-bold text-white">
              {s.title}
            </h2>
            <span className="text-sm font-semibold text-zinc-400">{plural(items.length)}</span>
          </div>
          <p className="text-sm text-zinc-500">{s.subtitle}</p>
        </div>
        {backlog && raw.length > 1 && (
          <div className="ml-auto">
            <label htmlFor={`${baseId}-ordem`} className="sr-only">
              Ordenar Quero jogar
            </label>
            <select
              id={`${baseId}-ordem`}
              value={sort}
              onChange={(e) => setSort(e.target.value as BacklogSort)}
              className="rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-xs font-semibold text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300"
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
      <div aria-hidden="true" className={`mt-4 h-px bg-gradient-to-r ${s.bar} opacity-40`} />
      {items.length === 0 ? (
        <div className="pixel-corners mt-5 flex items-center gap-4 border-2 border-dashed border-zinc-700 p-4">
          <span aria-hidden="true" className="grid h-[5.5rem] w-16 shrink-0 place-items-center border-2 border-dashed border-zinc-600 text-3xl text-zinc-500">
            +
          </span>
          <span>
            <span className="block font-bold text-zinc-200">Espaço livre</span>
            <span className="mt-1 block text-sm text-zinc-400">{s.empty}</span>
          </span>
        </div>
      ) : shelf ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end">
          <Shelf title={s.title} items={items} selected={items[selectedIndex].slug} onSelect={setChosen} />
          <div className="lg:mb-4">
            <ListEntry
              as="div"
              key={items[selectedIndex].slug}
              item={items[selectedIndex]}
              index={selectedIndex}
              time={times[items[selectedIndex].id]}
              slot={backlog ? { index: selectedIndex, total: items.length, manual: sort === "minha", time: times[items[selectedIndex].id] } : undefined}
            />
          </div>
        </div>
      ) : (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => (
            <ListEntry key={item.slug} item={item} index={index} time={times[item.id]} wish={wish} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Conteúdo da página Minha lista: lê o localStorage no navegador. */
export function MyList() {
  const list = useList();
  const deals = useWishlistDeals();
  const prices = useWishlistPrices();
  const lowest = useLowestNow(list ? Object.values(list).filter((i) => i.status === "desejo").map((i) => i.slug) : []);
  const baseId = useId().replace(/:/g, "");

  const note = (
    <p className="mt-12 text-xs text-zinc-500">A lista fica salva neste navegador. Em outro aparelho, a lista é outra.</p>
  );

  if (list === null) return <ListSkeleton />;

  const items = Object.values(list).sort((a, b) => b.addedAt - a.addedAt);
  if (items.length === 0) {
    return (
      <>
        <div className="mt-8 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-8 text-center">
          <p className="text-zinc-300">Sua lista está vazia. Use o ♡ nos jogos para salvar, ou traga sua biblioteca da Steam.</p>
          <div className="mt-4 flex justify-center">
            <SteamImport />
          </div>
          <Link
            href="/em-alta"
            className="bg-brand-gradient mt-4 inline-block rounded-full px-5 py-2 text-sm font-bold text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            Ver jogos em alta
          </Link>
        </div>
        {note}
      </>
    );
  }

  const byStatus = (st: ListStatus) => items.filter((i) => i.status === st);

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-400">{plural(items.length)} salvos</p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/minha-lista/retrospectiva"
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            Minha retrospectiva
          </Link>
          <Link
            href="/minha-lista/conquistas"
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            Conquistas
          </Link>
          <SteamImport />
          <ShareListButton items={items} />
        </div>
      </div>
      <nav aria-label="Resumo da lista" className="mt-5">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SECTION_ORDER.map((st) => {
            const s = SECTIONS[st];
            return (
              <li key={st}>
                <a
                  href={`#lista-${st}`}
                  aria-label={`${s.title}: ${plural(byStatus(st).length)}`}
                  className={`group relative block overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${s.glow} to-transparent p-3 transition-colors hover:border-white/25 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:p-4`}
                >
                  <span className={`grid h-8 w-8 place-items-center rounded-lg ring-1 ${s.chip}`}>{s.icon}</span>
                  <span className="font-display mt-3 block text-2xl font-bold text-white sm:text-3xl">{byStatus(st).length}</span>
                  <span className="block truncate text-xs font-semibold text-zinc-300 sm:text-sm">{s.title}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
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
