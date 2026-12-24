import type { GameSummary } from "@/lib/catalog/types";
import type { Db } from "@/lib/conta/dados";
import { notifyMany } from "@/lib/avisos/dados";
import { clubMonth, clubWeek, monthBounds, monthName, nextMonth, votingOpen, weekStart, WEEKS } from "./datas";
import { pickCandidates } from "./escolha";

export type ClubTopic = { week: number; id: number; title: string; replies: number };
export type ClubMonthSummary = { month: string; game: GameSummary; members: number; finished: number };
export type ClubPage = {
  month: string;
  game: GameSummary | null;
  members: number;
  finished: number;
  topics: ClubTopic[];
  /** Dia do mês em que abre o próximo tópico; null quando os 4 já abriram. */
  nextTopicDay: number | null;
  voting: { open: boolean; month: string; candidates: GameSummary[] };
  history: ClubMonthSummary[];
};
export type VoteResult = "ok" | "closed" | "invalid";

const HISTORY = 12;
const WEEK_TOPICS = [
  { title: "primeiras impressões", body: "Começou a jogar? Conte o que está achando das primeiras horas." },
  { title: "no meio do caminho", body: "Como está indo? Dúvidas, dicas e momentos favoritos até aqui." },
  { title: "reta final", body: "Perto do fim? Compartilhe dicas para quem ainda está no caminho (marque spoilers)." },
  { title: "zerei! o que achou?", body: "Zerou? Conte o que achou do jogo e dê sua nota. Spoilers liberados, mas marque-os." },
];

const rows = async <T,>(db: Db, sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;
const pastMembers = async (db: Db) => (await rows<{ user_id: string }>(db, `select distinct user_id from club_members`)).map((r) => r.user_id);

async function pastWinners(db: Db): Promise<Set<string>> {
  return new Set((await rows<{ slug: string }>(db, `select slug from club_months`)).map((r) => r.slug));
}

async function candidatesOf(db: Db, month: string): Promise<GameSummary[]> {
  return (await rows<{ game: GameSummary }>(db, `select game from club_candidates where month = $1 order by position`, [month])).map((r) => r.game);
}

/** Cria os candidatos do mês (se ainda não há). Devolve true se criou agora. */
async function ensureCandidates(db: Db, month: string, loadPool: () => Promise<GameSummary[]>, exclude: Set<string>): Promise<boolean> {
  if ((await candidatesOf(db, month)).length > 0) return false;
  const picks = pickCandidates(await loadPool(), exclude, month);
  if (picks.length === 0) return false;
  const r = await db.query(
    `insert into club_candidates (month, slug, game, position)
     select $1, x.slug, x.game, x.position from jsonb_to_recordset($2::jsonb) as x(slug text, game jsonb, position int)
     on conflict do nothing returning slug`,
    [month, JSON.stringify(picks.map((g, i) => ({ slug: g.slug, game: g, position: i })))],
  );
  return r.rows.length > 0;
}

/** Jogo do mês: o mais votado entre os candidatos (empate: nota maior); sem candidatos (1º mês), o site escolhe. */
async function ensureMonth(db: Db, month: string, loadPool: () => Promise<GameSummary[]>): Promise<void> {
  if ((await rows(db, `select 1 from club_months where month = $1`, [month])).length > 0) return;
  await ensureCandidates(db, month, loadPool, await pastWinners(db));
  const winner = (
    await rows<{ slug: string; game: GameSummary }>(
      db,
      `select c.slug, c.game from club_candidates c
       left join club_votes v on v.month = c.month and v.slug = c.slug
       where c.month = $1
       group by c.slug, c.game, c.position
       order by count(v.user_id) desc, (c.game->>'rating')::float desc nulls last, c.position
       limit 1`,
      [month],
    )
  )[0];
  if (!winner) return;
  const r = await db.query(`insert into club_months (month, slug, game) values ($1, $2, $3) on conflict do nothing returning month`, [month, winner.slug, winner.game]);
  if (r.rows.length > 0) {
    await notifyMany(db, await pastMembers(db), {
      kind: "clube", key: `clube:jogo:${month}`, text: `O jogo do clube de ${monthName(month)} é ${winner.game.name}`, href: "/clube", image: winner.game.coverUrl,
    });
  }
}

/** Tópicos das semanas que já começaram, no fórum do jogo, sem autor (aparecem como "Clube SavePoint"). */
async function ensureTopics(db: Db, month: string, game: GameSummary, upToWeek: number): Promise<void> {
  const have = new Set((await rows<{ week: number }>(db, `select week from club_topics where month = $1`, [month])).map((r) => Number(r.week)));
  for (let week = 1; week <= upToWeek; week++) {
    if (have.has(week)) continue;
    const t = WEEK_TOPICS[week - 1];
    const title = `Clube de ${monthName(month)} — Semana ${week}: ${t.title}`;
    const created = await rows<{ id: string | number }>(
      db,
      `insert into forum_topics (slug, game_name, user_id, tag, title, body) values ($1, $2, null, 'clube', $3, $4) returning id`,
      [game.slug, game.name, title, `${t.body}\n\nTópico do Clube do jogo do mês: ${game.name}.`],
    );
    const id = created[0].id;
    const r = await db.query(`insert into club_topics (month, week, topic_id) values ($1, $2, $3) on conflict do nothing returning week`, [month, week, id]);
    // Outra visita criou ao mesmo tempo: fica o dela.
    if (r.rows.length === 0) await db.query(`delete from forum_topics where id = $1`, [id]);
  }
}

/** Cria o que a data pede: jogo do mês, tópicos da semana e, a partir do dia 20, os candidatos do mês seguinte. */
export async function ensureClub(db: Db, now: number, loadPool: () => Promise<GameSummary[]>): Promise<void> {
  const month = clubMonth(now);
  // Clube que nunca começou, depois do dia 20: o 1º jogo fica para o mês seguinte, escolhido já por votação.
  const started = (await rows(db, `select 1 from club_months limit 1`)).length > 0;
  if (!started && votingOpen(now)) {
    await ensureCandidates(db, nextMonth(month), loadPool, new Set());
    return;
  }
  await ensureMonth(db, month, loadPool);
  const current = (await rows<{ game: GameSummary }>(db, `select game from club_months where month = $1`, [month]))[0];
  if (!current) return;
  await ensureTopics(db, month, current.game, clubWeek(now));
  if (votingOpen(now)) {
    const next = nextMonth(month);
    if (await ensureCandidates(db, next, loadPool, await pastWinners(db))) {
      await notifyMany(db, await pastMembers(db), {
        kind: "clube", key: `clube:votacao:${next}`, text: `A votação do clube de ${monthName(next)} está aberta`, href: "/clube#votacao", image: null,
      });
    }
  }
}

async function monthStats(db: Db, month: string, slug: string): Promise<{ members: number; finished: number }> {
  const [start, end] = monthBounds(month);
  const r = await rows<{ members: number; finished: number }>(
    db,
    `select (select count(*)::int from club_members where month = $1) as members,
       (select count(*)::int from club_members m join list_items li on li.user_id = m.user_id and li.slug = $2
          where m.month = $1 and li.status = 'zerei' and li.finished_at >= $3 and li.finished_at < $4) as finished`,
    [month, slug, start, end],
  );
  return r[0];
}

export async function getClubPage(db: Db, now: number): Promise<ClubPage> {
  const month = clubMonth(now);
  const current = (await rows<{ game: GameSummary }>(db, `select game from club_months where month = $1`, [month]))[0];
  const game = current?.game ?? null;
  const stats = game ? await monthStats(db, month, game.slug) : { members: 0, finished: 0 };
  const topics = (
    await rows<{ week: number; id: string | number; title: string; reply_count: number }>(
      db,
      `select c.week, t.id, t.title, t.reply_count from club_topics c join forum_topics t on t.id = c.topic_id
       where c.month = $1 and t.status = 'visible' and not t.deleted order by c.week`,
      [month],
    )
  ).map((t) => ({ week: Number(t.week), id: Number(t.id), title: t.title, replies: Number(t.reply_count) }));
  const week = clubWeek(now);
  const open = votingOpen(now);
  const next = nextMonth(month);
  const past = await rows<{ month: string; slug: string; game: GameSummary }>(
    db,
    `select month, slug, game from club_months where month < $1 order by month desc limit ${HISTORY}`,
    [month],
  );
  const history = await Promise.all(past.map(async (p) => ({ month: p.month, game: p.game, ...(await monthStats(db, p.month, p.slug)) })));
  return {
    month,
    game,
    ...stats,
    topics,
    nextTopicDay: game && week < WEEKS ? weekStart(month, week + 1) : null,
    voting: { open, month: next, candidates: open ? await candidatesOf(db, next) : [] },
    history,
  };
}

export async function joinClub(db: Db, userId: string, now: number): Promise<boolean> {
  const month = clubMonth(now);
  if ((await rows(db, `select 1 from club_months where month = $1`, [month])).length === 0) return false;
  await db.query(`insert into club_members (month, user_id) values ($1, $2) on conflict do nothing`, [month, userId]);
  return true;
}

export async function getMyClub(db: Db, userId: string, now: number): Promise<{ member: boolean; vote: string | null }> {
  const month = clubMonth(now);
  const [member, vote] = await Promise.all([
    rows(db, `select 1 from club_members where month = $1 and user_id = $2`, [month, userId]),
    rows<{ slug: string }>(db, `select slug from club_votes where month = $1 and user_id = $2`, [nextMonth(month), userId]),
  ]);
  return { member: member.length > 0, vote: vote[0]?.slug ?? null };
}

/** Vota (ou troca o voto) num candidato do mês seguinte, só com a votação aberta. */
export async function castVote(db: Db, userId: string, slug: string, now: number): Promise<VoteResult> {
  if (!votingOpen(now)) return "closed";
  const next = nextMonth(clubMonth(now));
  if ((await rows(db, `select 1 from club_candidates where month = $1 and slug = $2`, [next, slug])).length === 0) return "invalid";
  await db.query(
    `insert into club_votes (month, user_id, slug) values ($1, $2, $3)
     on conflict (month, user_id) do update set slug = excluded.slug, updated_at = now()`,
    [next, userId, slug],
  );
  return "ok";
}

export async function voteResults(db: Db, month: string): Promise<Record<string, number>> {
  const r = await rows<{ slug: string; n: number }>(db, `select slug, count(*)::int as n from club_votes where month = $1 group by slug`, [month]);
  return Object.fromEntries(r.map((x) => [x.slug, x.n]));
}

/** Todos os jogos do clube (mais recente primeiro), para os selos. */
export async function clubHistory(db: Db): Promise<{ month: string; slug: string }[]> {
  return rows<{ month: string; slug: string }>(db, `select month, slug from club_months order by month desc`);
}

/** /admin: troca um candidato (mantém a posição; os votos nele são descartados). */
export async function replaceCandidate(db: Db, month: string, oldSlug: string, game: GameSummary): Promise<boolean> {
  const r = await db.query(`update club_candidates set slug = $3, game = $4 where month = $1 and slug = $2 returning slug`, [month, oldSlug, game.slug, game]);
  if (r.rows.length === 0) return false;
  await db.query(`delete from club_votes where month = $1 and slug = $2`, [month, oldSlug]);
  return true;
}

