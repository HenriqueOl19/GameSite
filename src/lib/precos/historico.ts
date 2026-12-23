import type { Db } from "@/lib/conta/dados";
import type { PriceStore, StoreIds, StorePrice } from "./types";

export const HISTORY_DAYS = 90;
/** Dias distintos com preço antes de mostrar gráfico e selos. */
export const MIN_DAYS = 7;
const WATCH_TTL_DAYS = 60;

export type HistoryPoint = { store: PriceStore; day: string; final: number; initial: number };
export type History = { since: string | null; points: HistoryPoint[] };
export type HistorySummary = { days: number; lowest: { final: number; store: PriceStore; day: string }; usual: number; lowestNow: boolean };
export type Watch = { slug: string; name: string; storeIds: StoreIds };

/** "YYYY-MM-DD" no fuso de Brasília. */
export function saoPauloDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

// As consultas pedem o dia como texto (day::text), para não depender do fuso do servidor.
const dayStr = (d: Date | string) => (typeof d === "string" ? d.slice(0, 10) : d.toISOString().slice(0, 10));

/** Passa a acompanhar o jogo (ou renova a visita). */
export async function watchGame(db: Db, w: Watch): Promise<void> {
  await db.query(
    `insert into price_watch (slug, name, store_ids) values ($1, $2, $3)
     on conflict (slug) do update set name = excluded.name, store_ids = excluded.store_ids, last_seen_at = now()`,
    [w.slug, w.name, JSON.stringify(w.storeIds)],
  );
}

/** Grava o preço do dia de cada loja (o último do dia vence). Jogos grátis não entram. */
export async function recordPrices(db: Db, slug: string, prices: StorePrice[], day: string): Promise<void> {
  for (const p of prices) {
    if (p.free || p.final <= 0) continue;
    await db.query(
      `insert into price_history (slug, store, day, final, initial) values ($1, $2, $3, $4, $5)
       on conflict (slug, store, day) do update set final = excluded.final, initial = excluded.initial`,
      [slug, p.store, day, p.final, Math.max(p.initial, p.final)],
    );
  }
}

export async function getHistory(db: Db, slug: string, today: string, days = HISTORY_DAYS): Promise<History> {
  const [first, rows] = await Promise.all([
    db.query<{ since: Date | string | null }>(`select min(day)::text as since from price_history where slug = $1`, [slug]),
    db.query<{ store: PriceStore; day: Date | string; final: number; initial: number }>(
      `select store, day::text as day, final, initial from price_history
       where slug = $1 and day > ($2::date - $3::int) and day <= $2::date order by day, store`,
      [slug, today, days],
    ),
  ]);
  const since = first.rows[0]?.since;
  return {
    since: since ? dayStr(since) : null,
    points: rows.rows.map((r) => ({ store: r.store, day: dayStr(r.day), final: Number(r.final), initial: Number(r.initial) })),
  };
}

/** Menor preço (o mais recente em caso de empate), preço normal (mediana dos preços cheios) e se o menor de hoje empata com o mínimo abaixo do normal. */
export function summarize(points: HistoryPoint[], today: string): HistorySummary | null {
  const usable = points.filter((p) => p.day <= today);
  if (usable.length === 0) return null;
  let lowest = usable[0];
  for (const p of usable) if (p.final < lowest.final || (p.final === lowest.final && p.day > lowest.day)) lowest = p;
  const initials = usable.map((p) => p.initial).sort((a, b) => a - b);
  const mid = Math.floor(initials.length / 2);
  const usual = initials.length % 2 ? initials[mid] : Math.round((initials[mid - 1] + initials[mid]) / 2);
  const lastDay = usable.reduce((d, p) => (p.day > d ? p.day : d), usable[0].day);
  const nowMin = Math.min(...usable.filter((p) => p.day === lastDay).map((p) => p.final));
  return {
    days: new Set(usable.map((p) => p.day)).size,
    lowest: { final: lowest.final, store: lowest.store, day: lowest.day },
    usual,
    // Só é "menor preço" se estiver abaixo do preço normal (preço parado não conta).
    lowestNow: nowMin <= lowest.final && lowest.final < usual,
  };
}

/** Acompanhados ainda sem coleta hoje, os mais atrasados primeiro. */
export async function staleWatches(db: Db, today: string, limit: number): Promise<Watch[]> {
  const { rows } = await db.query<{ slug: string; name: string; store_ids: StoreIds }>(
    `select slug, name, store_ids from price_watch where last_checked_day is null or last_checked_day < $1::date
     order by last_checked_day nulls first, slug limit $2`,
    [today, limit],
  );
  return rows.map((r) => ({ slug: r.slug, name: r.name, storeIds: r.store_ids }));
}

export async function markChecked(db: Db, slug: string, today: string): Promise<void> {
  await db.query(`update price_watch set last_checked_day = $2::date where slug = $1`, [slug, today]);
}

/** Jogos das listas das contas que ainda não são acompanhados. */
export async function unwatchedListSlugs(db: Db, limit: number): Promise<string[]> {
  const { rows } = await db.query<{ slug: string }>(
    `select distinct li.slug from list_items li where not exists (select 1 from price_watch w where w.slug = li.slug) order by li.slug limit $1`,
    [limit],
  );
  return rows.map((r) => r.slug);
}

/** Jogos em alguma lista contam como vistos hoje. */
export async function touchListed(db: Db): Promise<void> {
  await db.query(`update price_watch set last_seen_at = now() where slug in (select slug from list_items)`);
}

/** Para de acompanhar quem ficou 60 dias sem visita e fora das listas (o histórico fica). */
export async function pruneWatches(db: Db): Promise<number> {
  const { rows } = await db.query(
    `delete from price_watch where last_seen_at < now() - make_interval(days => ${WATCH_TTL_DAYS}) returning slug`,
  );
  return rows.length;
}

/** Dos jogos dados, os que estão no menor preço dos últimos 90 dias (com dados suficientes). */
export async function lowestNowFor(db: Db, slugs: string[], today: string): Promise<string[]> {
  if (slugs.length === 0) return [];
  const { rows } = await db.query<{ slug: string; store: PriceStore; day: Date | string; final: number; initial: number }>(
    `select slug, store, day::text as day, final, initial from price_history
     where slug = any($1::text[]) and day > ($2::date - ${HISTORY_DAYS}) and day <= $2::date`,
    [slugs.slice(0, 200), today],
  );
  const bySlug = new Map<string, HistoryPoint[]>();
  for (const r of rows) {
    const list = bySlug.get(r.slug) ?? [];
    list.push({ store: r.store, day: dayStr(r.day), final: Number(r.final), initial: Number(r.initial) });
    bySlug.set(r.slug, list);
  }
  return slugs.filter((s) => {
    const sum = summarize(bySlug.get(s) ?? [], today);
    return sum !== null && sum.days >= MIN_DAYS && sum.lowestNow;
  });
}
