"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatBRL } from "@/lib/precos/formato";
import { HISTORY_DAYS, MIN_DAYS, saoPauloDay, type HistoryPoint, type HistorySummary } from "@/lib/precos/historico";
import { buyAdvice, type BuyAdviceKind } from "@/lib/precos/vale";
import type { PriceStore } from "@/lib/precos/types";

type Data = { since: string | null; points: HistoryPoint[]; summary: HistorySummary | null };

/** Cor fixa por loja (paleta categórica validada no fundo escuro; a cor segue a loja, nunca a posição). */
const STORE_COLOR: Record<PriceStore, string> = {
  steam: "#338ced",
  gog: "#e76624",
  playstation: "#00a888",
  xbox: "#d28e05",
  nintendo: "#e24d8b",
  "app-store": "#0aac23",
};
const STORE_LABEL: Record<PriceStore, string> = { steam: "Steam", gog: "GOG", playstation: "PlayStation", xbox: "Xbox", nintendo: "Nintendo", "app-store": "App Store" };
const ORDER: PriceStore[] = ["steam", "gog", "playstation", "xbox", "nintendo", "app-store"];

const SURFACE = "#0c0c0f";
const GRID = "#303030";
const AXIS_TEXT = "#9c9c9c";
const H = 220;
const M = { top: 16, right: 16, bottom: 28, left: 68 };

const ddmm = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
const dayMs = (day: string) => Date.parse(`${day}T12:00:00Z`);

/** Ticks redondos de 0 até acima do máximo (em centavos). */
function niceTicks(max: number): number[] {
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

const axisBRL = (cents: number) => `R$ ${Math.round(cents / 100).toLocaleString("pt-BR")}`;

/** Preço de cada loja num dia: o último registrado até aquele dia (preço não muda entre coletas). */
function valuesAt(byStore: Map<PriceStore, HistoryPoint[]>, day: string): { store: PriceStore; final: number }[] {
  const out: { store: PriceStore; final: number }[] = [];
  for (const store of ORDER) {
    const pts = byStore.get(store);
    if (!pts) continue;
    let last: HistoryPoint | undefined;
    for (const p of pts) if (p.day <= day) last = p;
    if (last) out.push({ store, final: last.final });
  }
  return out;
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
}

function Chart({ points, usual }: { points: HistoryPoint[]; usual: number }) {
  const { ref, width } = useWidth();
  const [active, setActive] = useState<number | null>(null);

  const { days, byStore, stores } = useMemo(() => {
    const days = [...new Set(points.map((p) => p.day))].sort();
    const byStore = new Map<PriceStore, HistoryPoint[]>();
    for (const p of [...points].sort((a, b) => a.day.localeCompare(b.day))) {
      const list = byStore.get(p.store) ?? [];
      list.push(p);
      byStore.set(p.store, list);
    }
    return { days, byStore, stores: ORDER.filter((s) => byStore.has(s)) };
  }, [points]);

  const first = dayMs(days[0]);
  const last = dayMs(days[days.length - 1]);
  const ticks = niceTicks(Math.max(usual, ...points.map((p) => p.final)) * 1.08);
  const yMax = ticks[ticks.length - 1];
  const plotW = width - M.left - M.right;
  const plotH = H - M.top - M.bottom;
  const x = (day: string) => M.left + (last === first ? plotW : ((dayMs(day) - first) / (last - first)) * plotW);
  const y = (cents: number) => M.top + plotH - (cents / yMax) * plotH;

  // Linha em degraus: o preço vale até a próxima coleta; a última estende até o fim do período.
  const path = (pts: HistoryPoint[]) => {
    let d = `M${x(pts[0].day)},${y(pts[0].final)}`;
    for (let i = 1; i < pts.length; i++) d += `H${x(pts[i].day)}V${y(pts[i].final)}`;
    return d + `H${x(days[days.length - 1])}`;
  };

  const xTicks = days.length <= 4 ? days : [0, 1, 2, 3].map((i) => days[Math.round((i * (days.length - 1)) / 3)]);
  const activeDay = active === null ? null : days[active];
  const readout = activeDay ? valuesAt(byStore, activeDay) : [];

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * plotW + M.left;
    let best = 0;
    for (let i = 1; i < days.length; i++) if (Math.abs(x(days[i]) - px) < Math.abs(x(days[best]) - px)) best = i;
    setActive(best);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = active ?? days.length - 1;
    const next = e.key === "ArrowLeft" ? i - 1 : e.key === "ArrowRight" ? i + 1 : e.key === "Home" ? 0 : e.key === "End" ? days.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    setActive(Math.min(days.length - 1, Math.max(0, next)));
  };

  const readoutLeft = activeDay ? Math.min(Math.max(x(activeDay) - 80, 0), width - 168) : 0;

  return (
    <div className="relative">
      {stores.length > 1 && (
        <ul aria-label="Lojas" className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-300">
          {stores.map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="inline-block h-0.5 w-4 rounded-full" style={{ background: STORE_COLOR[s] }} />
              {STORE_LABEL[s]}
            </li>
          ))}
        </ul>
      )}
      <div
        ref={ref}
        tabIndex={0}
        aria-label="Navegar pelos dias do gráfico"
        onFocus={() => setActive((a) => a ?? days.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={onKey}
        className="relative rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        <svg
          role="img"
          aria-label={`Histórico de preços de ${ddmm(days[0])} a ${ddmm(days[days.length - 1])}, por loja. Os valores estão na tabela abaixo.`}
          width={width}
          height={H}
          className="block max-w-full touch-pan-y"
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? "#474747" : GRID} strokeWidth={1} />
              <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={AXIS_TEXT} className="tabular-nums">
                {axisBRL(t)}
              </text>
            </g>
          ))}
          {xTicks.map((d, i) => (
            <text key={`${d}-${i}`} x={x(d)} y={H - 8} fontSize={11} fill={AXIS_TEXT} textAnchor={i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle"}>
              {ddmm(d)}
            </text>
          ))}
          <line x1={M.left} x2={width - M.right} y1={y(usual)} y2={y(usual)} stroke={AXIS_TEXT} strokeWidth={1.5} strokeDasharray="6 4" />
          {stores.map((s) => (
            <path key={s} data-store={s} d={path(byStore.get(s)!)} fill="none" stroke={STORE_COLOR[s]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {/* Rótulo por cima das linhas, com contorno da cor do fundo para não embaralhar. */}
          <text x={width - M.right} y={y(usual) - 6} textAnchor="end" fontSize={11} fill={AXIS_TEXT} stroke={SURFACE} strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">
            Preço normal {formatBRL(usual)}
          </text>
          {activeDay && (
            <g>
              <line x1={x(activeDay)} x2={x(activeDay)} y1={M.top} y2={M.top + plotH} stroke="#71717a" strokeWidth={1} />
              {readout.map((r) => (
                <circle key={r.store} cx={x(activeDay)} cy={y(r.final)} r={4.5} fill={STORE_COLOR[r.store]} stroke={SURFACE} strokeWidth={2} />
              ))}
            </g>
          )}
          <rect
            x={M.left}
            y={M.top}
            width={plotW}
            height={plotH}
            fill="transparent"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setActive(null)}
          />
        </svg>
        {activeDay && (
          <div
            data-testid="price-readout"
            aria-live="polite"
            className="pointer-events-none absolute top-0 w-40 rounded-lg border border-white/10 bg-zinc-950/95 px-3 py-2 text-xs shadow-lg"
            style={{ left: readoutLeft }}
          >
            <p className="text-zinc-400">{ddmm(activeDay)}</p>
            <ul className="mt-1 space-y-0.5">
              {readout.map((r) => (
                <li key={r.store} className="flex items-center gap-2">
                  <span aria-hidden="true" className="inline-block h-0.5 w-3 rounded-full" style={{ background: STORE_COLOR[r.store] }} />
                  <span className="font-bold text-white tabular-nums">{formatBRL(r.final)}</span>
                  <span className="text-zinc-400">{STORE_LABEL[r.store]}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <details className="mt-3 text-sm text-zinc-300">
        <summary className="cursor-pointer text-xs text-zinc-400 hover:text-zinc-200">Ver os preços em tabela</summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-white/10">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="sticky top-0 bg-zinc-900 text-zinc-400">
              <tr>
                <th scope="col" className="px-3 py-1.5 font-semibold">Dia</th>
                {stores.map((s) => (
                  <th key={s} scope="col" className="px-3 py-1.5 font-semibold">{STORE_LABEL[s]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d} className="border-t border-white/5">
                  <th scope="row" className="px-3 py-1 font-normal text-zinc-400">{ddmm(d)}</th>
                  {stores.map((s) => {
                    const p = byStore.get(s)!.find((q) => q.day === d);
                    return <td key={s} className="px-3 py-1">{p ? formatBRL(p.final) : "—"}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

const ADVICE_TITLE: Record<BuyAdviceKind, string> = {
  bom: "Bom momento para comprar",
  promocao: "Em promoção, mas já esteve mais barato",
  esperar: "Talvez valha esperar",
  estavel: "Preço estável",
};
const ADVICE_BORDER: Record<BuyAdviceKind, string> = {
  bom: "border-emerald-400",
  promocao: "border-cyan-400",
  esperar: "border-violet-500",
  estavel: "border-zinc-500",
};

/** "Vale a pena comprar agora?": compara o preço de hoje com o menor e o normal do período. */
function BuyAdviceBox({ points, since }: { points: HistoryPoint[]; since: string }) {
  const today = saoPauloDay(new Date());
  const advice = buyAdvice(points, today);
  if (!advice) return null;
  const cutoff = new Date(Date.parse(`${today}T12:00:00Z`) - HISTORY_DAYS * 86_400_000).toISOString().slice(0, 10);
  // Com menos de 90 dias de dados, diz desde quando: "nos últimos 90 dias" seria exagero.
  const period = since > cutoff ? `desde ${ddmm(since)}` : `nos últimos ${HISTORY_DAYS} dias`;
  const Period = period.charAt(0).toUpperCase() + period.slice(1);
  const { kind, now, lowest, sales } = advice;
  const nowText = `${formatBRL(now.final)} na ${STORE_LABEL[now.store]}`;

  let text: string;
  if (kind === "bom") {
    text = now.final <= lowest.final
      ? `${nowText} é o menor preço ${period}.`
      : `${nowText} está perto do menor preço ${period} (${formatBRL(lowest.final)}).`;
  } else if (kind === "promocao") {
    text = `Hoje ${nowText}. O menor preço ${period} foi ${formatBRL(lowest.final)} na ${STORE_LABEL[lowest.store]}, em ${ddmm(lowest.day)}.`;
  } else if (kind === "esperar") {
    text = `Hoje está no preço normal (${formatBRL(now.final)}). ${Period} entrou em promoção ${sales} ${sales === 1 ? "vez" : "vezes"} e chegou a ${formatBRL(lowest.final)}.`;
  } else {
    text = `Não entrou em promoção ${period}, então esperar pode não adiantar.`;
  }

  return (
    <section aria-labelledby="vale-a-pena" className={`mt-4 rounded-lg border-l-4 bg-white/5 px-4 py-3 ${ADVICE_BORDER[kind]}`}>
      <h4 id="vale-a-pena" className="text-xs text-zinc-400">Vale a pena comprar agora?</h4>
      <p className="mt-0.5 font-semibold text-white">{ADVICE_TITLE[kind]}</p>
      <p className="mt-1 text-sm text-zinc-300">{text}</p>
    </section>
  );
}

/** Histórico de preços do jogo (90 dias): gráfico por loja, menor preço e preço normal. Some sem dados. */
export function PriceHistory({ slug }: { slug: string }) {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/precos/historico?jogo=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Data>) : null))
      .catch(() => null)
      .then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, [slug]);

  if (!data || !data.since || !data.summary || data.points.length === 0) return null;
  const { summary } = data;

  if (summary.days < MIN_DAYS) {
    return <p className="mt-4 text-xs text-zinc-500">Começamos a acompanhar este jogo em {ddmm(data.since)}.</p>;
  }

  return (
    <section aria-labelledby="historico-precos" className="mt-6 panel p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h3 id="historico-precos" className="font-menu text-lg font-semibold text-white">
          Histórico de preços
        </h3>
        {summary.lowestNow && (
          <span className="rounded-full bg-cyan-400/15 px-2.5 py-0.5 text-xs font-bold text-cyan-200">Menor preço dos últimos 90 dias</span>
        )}
      </div>
      <BuyAdviceBox points={data.points} since={data.since} />
      <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-zinc-400">Menor preço em 90 dias</dt>
          <dd className="font-semibold text-white">
            {formatBRL(summary.lowest.final)} na {STORE_LABEL[summary.lowest.store]}, em {ddmm(summary.lowest.day)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-400">Preço normal</dt>
          <dd className="font-semibold text-white">{formatBRL(summary.usual)}</dd>
        </div>
      </dl>
      <div className="mt-4">
        <Chart points={data.points} usual={summary.usual} />
      </div>
      <p className="mt-3 text-xs text-zinc-500">Acompanhamos este jogo desde {ddmm(data.since)}. Um preço por loja por dia.</p>
    </section>
  );
}
