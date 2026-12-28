import type { Db } from "@/lib/conta/dados";
import type { GameSummary } from "@/lib/catalog/types";
import { formatBRL } from "@/lib/precos/formato";
import { notify, notifyMany } from "./dados";

/** Jogo lançado com dia exato (timestamp em segundos). */
export type ReleasedGame = { slug: string; name: string; coverUrl: string | null; timestamp: number };
/** Quais destes slugs saíram entre `from` e `to` (segundos), só com dia exato. */
export type ReleasedLookup = (slugs: string[], from: number, to: number) => Promise<ReleasedGame[]>;

/** Quantos dias para trás um lançamento ainda é avisado (se a tarefa falhar num dia, avisa no seguinte). */
const RELEASE_WINDOW_DAYS = 2;

const DAY_MS = 86_400_000;
/** Meia-noite do dia em Brasília (sem horário de verão desde 2019). */
const startOfDay = (day: string) => Date.parse(`${day}T00:00:00-03:00`);
const spDay = (ms: number) => new Date(ms - 3 * 3_600_000).toISOString().slice(0, 10);

type TargetRow = { user_id: string; slug: string; target: number; low: number; game: GameSummary };

/**
 * Preço-alvo: avisa quem tem o jogo na lista de desejos quando o menor preço de hoje chega ao alvo.
 * Avisa uma vez; volta a avisar só depois de um dia com preço acima do alvo. Dia sem preço não muda nada.
 */
export async function targetAlerts(db: Db, today: string): Promise<number> {
  const items = `
    with low as (select slug, min(final) as low from price_history where day = $1 group by slug)
    select li.user_id, li.slug, li.target, low.low, li.game
    from list_items li join low on low.slug = li.slug
    where li.status = 'desejo' and li.target is not null`;
  // Alvo fora da lista ou sem alvo: o estado não serve mais.
  await db.query(
    `delete from price_alert_state s where not exists (
       select 1 from list_items li where li.user_id = s.user_id and li.slug = s.slug and li.status = 'desejo' and li.target is not null)`,
  );
  const { rows } = await db.query<TargetRow>(items, [today]);
  let sent = 0;
  for (const r of rows) {
    if (r.low > r.target) {
      await db.query(`delete from price_alert_state where user_id = $1 and slug = $2`, [r.user_id, r.slug]);
      continue;
    }
    const fresh = await db.query(
      `insert into price_alert_state (user_id, slug) values ($1, $2) on conflict do nothing returning slug`,
      [r.user_id, r.slug],
    );
    if (fresh.rows.length === 0) continue;
    sent += await notify(db, r.user_id, {
      kind: "alvo",
      key: `alvo:${r.slug}:${today}`,
      text: `${r.game.name} chegou a ${formatBRL(r.low)} (seu alvo: ${formatBRL(r.target)})`,
      href: `/jogo/${r.slug}`,
      image: r.game.coverUrl ?? null,
    });
  }
  return sent;
}

/** Lançamentos: avisa quem segue o jogo ou o tem no Quero jogar (comprado ou não), no dia em que sai (ou até 2 dias depois). */
export async function releaseAlerts(db: Db, released: ReleasedLookup, today: string): Promise<number> {
  const { rows } = await db.query<{ slug: string; user_id: string }>(
    `select slug, user_id from game_follows
     union select slug, user_id from list_items where status in ('quero', 'desejo')`,
  );
  if (rows.length === 0) return 0;
  const users = new Map<string, string[]>();
  for (const r of rows) users.set(r.slug, [...(users.get(r.slug) ?? []), r.user_id]);

  const end = startOfDay(today) + DAY_MS;
  const from = (startOfDay(today) - RELEASE_WINDOW_DAYS * DAY_MS) / 1000;
  const games = await released([...users.keys()], from, end / 1000 - 1);
  let sent = 0;
  for (const g of games) {
    const ids = users.get(g.slug);
    if (!ids) continue;
    const ago = Math.round((startOfDay(today) - startOfDay(spDay(g.timestamp * 1000))) / DAY_MS);
    const when = ago <= 0 ? "hoje" : ago === 1 ? "ontem" : `há ${ago} dias`;
    sent += await notifyMany(db, ids, { kind: "lancamento", key: `lancamento:${g.slug}`, text: `${g.name} foi lançado ${when}`, href: `/jogo/${g.slug}`, image: g.coverUrl });
  }
  return sent;
}
