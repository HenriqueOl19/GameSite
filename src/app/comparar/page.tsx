import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { CompareAddGame } from "@/components/CompareAddGame";
import { CompareSync } from "@/components/CompareSync";
import { ClassIndBadge } from "@/components/FichaCards";
import { ScaleIcon } from "@/components/icons";
import { PlatformIcon } from "@/components/PlatformIcon";
import { SaveToListButton } from "@/components/SaveToListButton";
import { getJogo } from "@/lib/catalog/catalog";
import { compareHighlights, MAX_COMPARE_SLUGS, parseCompareSlugs, portugueseText, type HighlightRow } from "@/lib/catalog/comparar";
import { releasePhrase } from "@/lib/catalog/detalhes";
import { formatHours, GAME_MODE_LABEL } from "@/lib/catalog/ficha";
import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import type { GameDetail, GameSummary } from "@/lib/catalog/types";
import { formatBRL, getPrecos } from "@/lib/precos/precos";
import { getAssinaturas } from "@/lib/precos/assinaturas";
import type { StorePrice, Subscription } from "@/lib/precos/types";
import { SubscriptionBadge } from "@/components/StorePrices";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Busca os jogos em paralelo. Inexistentes são ignorados; falhas do IGDB também,
 * mas ficam marcadas em `failed` para não mexer na seleção salva.
 */
async function loadGames(searchParams: Props["searchParams"]): Promise<{ games: GameDetail[]; failed: boolean }> {
  const slugs = parseCompareSlugs((await searchParams).jogos);
  const results = await Promise.allSettled(slugs.map((s) => getJogo(s)));
  const games: GameDetail[] = [];
  let failed = false;
  for (const r of results) {
    if (r.status === "rejected") failed = true;
    else if (r.value && !games.some((g) => g.id === r.value!.id)) games.push(r.value);
  }
  return { games, failed };
}

const syncItems = (games: GameDetail[]) => games.map(({ id, slug, name, coverUrl }) => ({ id, slug, name, coverUrl }));

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { games } = await loadGames(searchParams);
  if (games.length < 2) return { title: "Comparar jogos — SavePoint" };
  const title = `Comparar: ${games.map((g) => g.name).join(" × ")} — SavePoint`;
  const image = `/api/og/comparar?jogos=${games.map((g) => g.slug).join(",")}`;
  return { title, openGraph: { title, images: [image] }, twitter: { card: "summary_large_image", title, images: [image] } };
}

type HighlightKey = HighlightRow | "price";
const PRICE_WAIT_MS = 3000;

const HIGHLIGHT_LABEL: Record<HighlightKey, string> = {
  price: "Mais barato",
  critics: "Maior nota",
  players: "Maior nota",
  time: "Mais curto",
  platforms: "Mais plataformas",
  portuguese: "Melhor em português",
};

const toSummary = (g: GameDetail): GameSummary => ({
  id: g.id,
  slug: g.slug,
  name: g.name,
  coverUrl: g.coverUrl,
  year: g.year,
  rating: g.rating,
  genres: g.genres,
  platformFamilies: g.platformFamilies,
});

const empty = <span className="text-zinc-600">—</span>;

/** Menor preço de cada jogo (por id); `null` = sem preço nas lojas. */
type BestPrices = Map<number, StorePrice | null>;
type Subs = Map<number, Subscription[]>;
type Row = { label: string; highlight?: HighlightKey; render: (g: GameDetail, best: BestPrices, subs: Subs) => ReactNode };

const ROWS: Row[] = [
  {
    label: "Nota da crítica",
    highlight: "critics",
    render: (g) => (g.ratings.critics ? <span className="font-display text-2xl font-bold text-white">{g.ratings.critics.score}</span> : empty),
  },
  {
    label: "Nota dos jogadores",
    highlight: "players",
    render: (g) => (g.ratings.players ? <span className="font-display text-2xl font-bold text-white">{g.ratings.players.score}</span> : empty),
  },
  {
    label: "Menor preço",
    highlight: "price",
    render: (g, best) => {
      const p = best.get(g.id);
      if (!p) return empty;
      return (
        <span>
          <span className="font-display text-lg font-bold text-white">{p.free ? "Grátis" : formatBRL(p.final)}</span>{" "}
          <span className="text-zinc-400">na {p.label}</span>
          {p.discountPercent > 0 && <span className="ml-1.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-bold text-emerald-300">-{p.discountPercent}%</span>}
        </span>
      );
    },
  },
  {
    label: "Assinaturas",
    render: (g, _best, subs) => {
      const list = subs.get(g.id) ?? [];
      if (list.length === 0) return empty;
      return (
        <span className="flex flex-wrap gap-1.5">
          {list.map((s) => (
            <SubscriptionBadge key={s} subscription={s} short />
          ))}
        </span>
      );
    },
  },
  { label: "Lançamento", render: (g) => releasePhrase(g.release, new Date()).text || empty },
  { label: "Estúdio", render: (g) => g.developer ?? empty },
  {
    label: "Plataformas",
    highlight: "platforms",
    render: (g) => {
      const on = g.platforms.filter((p) => p.available);
      if (on.length === 0) return empty;
      return (
        <span className="flex flex-wrap gap-2">
          <span className="sr-only">{on.map((p) => PLATFORM_LABEL[p.family]).join(", ")}</span>
          {on.map((p) => (
            <PlatformIcon key={p.family} family={p.family} className="h-4 w-4" />
          ))}
        </span>
      );
    },
  },
  { label: "Português", highlight: "portuguese", render: (g) => portugueseText(g.portuguese) },
  { label: "Classificação", render: (g) => (g.classInd ? <ClassIndBadge rating={g.classInd} size="sm" /> : empty) },
  {
    label: "Tempo para zerar",
    highlight: "time",
    render: (g) => (g.timeToBeat?.hastily ? `${formatHours(g.timeToBeat.hastily)} (história)` : empty),
  },
  {
    label: "Modos de jogo",
    render: (g) => (g.gameModes.length ? g.gameModes.map((m) => GAME_MODE_LABEL[m]).filter(Boolean).join(", ") : empty),
  },
  {
    label: "Estilos",
    render: (g) =>
      g.tags.length ? (
        <span className="flex flex-wrap gap-1.5">
          {g.tags.slice(0, 4).map((t) =>
            t.styleSlug ? (
              <Link key={t.name} href={`/estilo/${t.styleSlug}`} className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-zinc-200 hover:bg-violet-500/20">
                {t.name}
              </Link>
            ) : (
              <span key={t.name} className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-zinc-400">
                {t.name}
              </span>
            ),
          )}
        </span>
      ) : (
        empty
      ),
  },
];

export default async function CompararPage({ searchParams }: Props) {
  const { games, failed } = await loadGames(searchParams);

  if (games.length === 0 || (failed && games.length < 2)) {
    return (
      <div className="pt-8">
        {!failed && <CompareSync items={[]} />}
        <h1 className="font-menu text-3xl font-semibold text-white sm:text-4xl">Comparar jogos</h1>
        {failed ? (
          <p className="mt-8 rounded-md bg-zinc-900 p-4 text-zinc-300">Não foi possível carregar os jogos agora.</p>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-8 text-center">
            <p className="text-zinc-300">
              Escolha pelo menos 2 jogos para comparar. Use o botão{" "}
              <ScaleIcon className="inline h-4 w-4 align-[-2px] text-cyan-300" />
              <span className="sr-only">(balança)</span> nos cards ou busque abaixo.
            </p>
            <div className="mx-auto mt-5 max-w-sm text-left">
              <CompareAddGame current={[]} />
            </div>
            <Link
              href="/em-alta"
              className="bg-brand-gradient mt-5 inline-block rounded-full px-5 py-2 text-sm font-bold text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            >
              Ver jogos em alta
            </Link>
          </div>
        )}
      </div>
    );
  }

  // Preços das lojas (cache de 6 h). Uma falha só deixa aquele jogo sem preço.
  // Até 3 s: uma loja travada não segura a página (o jogo fica sem preço nesta visita).
  const withTimeout = <T,>(p: Promise<T[]>) => Promise.race([p, new Promise<T[]>((resolve) => setTimeout(() => resolve([]), PRICE_WAIT_MS))]);
  const [priceResults, subResults] = await Promise.all([
    Promise.allSettled(games.map((g) => withTimeout(getPrecos(g.storeIds)))),
    Promise.allSettled(games.map((g) => withTimeout(getAssinaturas(g.storeIds)))),
  ]);
  const subs: Subs = new Map(games.map((g, i) => [g.id, subResults[i].status === "fulfilled" ? subResults[i].value : []]));
  const best: BestPrices = new Map(
    games.map((g, i) => {
      const r = priceResults[i];
      const list = r.status === "fulfilled" ? r.value : [];
      return [g.id, list.length ? list.reduce((a, b) => (b.final < a.final ? b : a)) : null];
    }),
  );
  const priced = [...best.entries()].filter((e): e is [number, StorePrice] => e[1] !== null);
  const minPrice = priced.length ? Math.min(...priced.map(([, p]) => p.final)) : null;

  // Com 1 jogo só não há com quem comparar: sem destaques.
  const highlights: Record<HighlightKey, Set<number>> | null =
    games.length >= 2
      ? { ...compareHighlights(games), price: new Set(priced.filter(([, p]) => p.final === minPrice).map(([id]) => id)) }
      : null;
  const slugs = games.map((g) => g.slug);
  const canAdd = games.length < MAX_COMPARE_SLUGS;
  const without = (slug: string) => {
    const rest = slugs.filter((s) => s !== slug);
    return rest.length ? `/comparar?jogos=${rest.join(",")}` : "/comparar";
  };

  return (
    <div className="pt-8">
      {!failed && <CompareSync items={syncItems(games)} />}
      <h1 className="font-menu text-3xl font-semibold text-white sm:text-4xl">Comparar jogos</h1>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-36 bg-zinc-950 p-3">
                <span className="sr-only">Jogo</span>
              </th>
              {games.map((g) => (
                <th key={g.id} scope="col" className="bg-zinc-950/60 p-4 text-left align-top font-normal">
                  <div className="flex gap-3">
                    <div className="relative aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-800 ring-1 ring-white/10">
                      {g.coverUrl && <Image src={g.coverUrl} alt="" fill sizes="64px" className="object-cover" />}
                    </div>
                    <div className="min-w-0">
                      <Link href={`/jogo/${g.slug}`} className="font-display text-base font-bold text-white hover:text-violet-200">
                        {g.name}
                      </Link>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <SaveToListButton game={toSummary(g)} compact />
                        <Link
                          href={without(g.slug)}
                          aria-label={`Tirar ${g.name}`}
                          className="text-xs font-semibold text-zinc-400 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
                        >
                          Tirar
                        </Link>
                      </div>
                    </div>
                  </div>
                </th>
              ))}
              {canAdd && (
                <th scope="col" className="bg-zinc-950/30 p-4 text-left align-top font-normal">
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-zinc-200">
                    <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-full border border-dashed border-white/30 text-xs">+</span>
                    {games.length === 1 ? "Adicione mais 1 jogo para comparar" : "Adicionar um 3º jogo"}
                  </p>
                  <CompareAddGame current={slugs} />
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label} className="border-t border-white/5">
                <th scope="row" className="sticky left-0 z-10 bg-zinc-950 p-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {row.label}
                </th>
                {games.map((g) => {
                  const hit = row.highlight && highlights ? highlights[row.highlight].has(g.id) : false;
                  return (
                    <td key={g.id} data-highlight={hit || undefined} className={`p-3 align-top text-zinc-200 ${hit ? "bg-emerald-500/10" : ""}`}>
                      <div>{row.render(g, best, subs)}</div>
                      {hit && row.highlight && (
                        <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-emerald-300">
                          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor">
                            <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z" />
                          </svg>
                          {HIGHLIGHT_LABEL[row.highlight]}
                        </p>
                      )}
                    </td>
                  );
                })}
                {canAdd && <td className="border-l border-dashed border-white/10" />}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
