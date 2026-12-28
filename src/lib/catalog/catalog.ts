import "server-only";
import { hasKnownWordStart, mergeSoundResults, nameContainsQuery, POPULARITY_FIELD, rankTextResults, type TextRow } from "./buscaTexto";
import { matchBySound, type SoundEntry } from "./buscaSom";
import { shareInFlight } from "@/lib/util/emAndamento";
import { igdbQuery } from "@/lib/igdb/client";
import { POPULARITY_TYPE_PLAYING, REVALIDATE } from "@/lib/igdb/constants";
import { escapeApicalypse } from "@/lib/igdb/escape";
import { GAME_DETAIL_FIELDS, GAME_SUMMARY_FIELDS, heroImageUrl, mapGameDetail, mapGameSummary, passesCommonFilters } from "./mappers";
import { baseFilters, rankByPopularity, recentCutoff, releasedBy } from "./ranking";
import { findStyle, styleWhereClause } from "./styles";
import { mapTimeToBeat } from "./ficha";
import { mapRelease } from "./detalhes";
import { filtersWhere, type SearchFilters } from "./filtros";
import { platformsWhere } from "@/lib/plataformas/consoles";
import { getGamePassIds } from "@/lib/precos/assinaturas";
import { mapStoreIds } from "@/lib/precos/ids";
import type { StoreIds } from "@/lib/precos/types";
import type { GameDetail, GameSummary, PlatformFamily, ReleaseInfo, SeriesRef, Style, TimeToBeat } from "./types";
import { GAME_SLUG } from "@/lib/catalog/slug";

/** Uma plataforma, várias (basta estar em uma) ou nenhuma (todas). */
export type PlatformFilterArg = PlatformFamily | PlatformFamily[] | null | undefined;
const asFamilies = (p: PlatformFilterArg): PlatformFamily[] => (p ? (Array.isArray(p) ? p : [p]) : []);
const withPlatform = (where: string, platform?: PlatformFilterArg) => {
  const cond = platformsWhere(asFamilies(platform));
  return cond ? `${where} & ${cond}` : where;
};

export type TrendingGame = GameSummary & { heroUrl: string | null };
export type UpcomingGame = GameSummary & { release: ReleaseInfo };

const DAY_S = 86_400;
const JUST_RELEASED_DAYS = 30;
const UPCOMING_DAYS = 180;
const RELEASE_FIELDS = "release_dates.date,release_dates.date_format,release_dates.y,release_dates.m";
export type StyleSort = "em-alta" | "melhores" | "lancamentos";
export type StylePage = { games: GameSummary[]; hasMore: boolean };

const PAGE_SIZE = 30;
const MIN_RATING_COUNT = 20;
/** O IGDB devolve no máximo 500 linhas por consulta. */
const MAX_LIMIT = 500;
/** Páginas do ranking olhadas para "em alta" (1500 posições): só ~4% dos mais jogados são recentes. */
const TRENDING_POPULARITY_PAGES = 3;
/** Páginas de lançamentos recentes de um estilo usadas como candidatos. */
const STYLE_CANDIDATE_PAGES = 2;

const chunks = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/** Ranking de popularidade (tipo "Jogando"), página a página, ou só dos `gameIds` dados. */
export async function getPopularity(opts: { pages?: number; gameIds?: number[] } = {}): Promise<Map<number, number>> {
  const where = `popularity_type = ${POPULARITY_TYPE_PLAYING}`;
  const bodies = opts.gameIds
    ? chunks(opts.gameIds, MAX_LIMIT).map(
        (ids) => `fields game_id,value; where ${where} & game_id = (${ids.join(",")}); sort value desc; limit ${MAX_LIMIT};`,
      )
    : Array.from(
        { length: opts.pages ?? 1 },
        (_, page) => `fields game_id,value; where ${where}; sort value desc; limit ${MAX_LIMIT}; offset ${page * MAX_LIMIT};`,
      );
  const results = await Promise.all(
    bodies.map((body) =>
      igdbQuery<{ game_id: number; value: number }>("popularity_primitives", body, { revalidate: REVALIDATE.ranking }),
    ),
  );
  return new Map(results.flat().map((r) => [r.game_id, r.value]));
}

/** Jogos do ranking que passam por `extraWhere`, na ordem da popularidade. */
async function rankedGames(extraWhere: string, fields: string, limit: number, pages: number): Promise<unknown[]> {
  const popularity = await getPopularity({ pages });
  if (popularity.size === 0) return [];
  const results = await Promise.all(
    chunks([...popularity.keys()], MAX_LIMIT).map((ids) =>
      igdbQuery<{ id: number }>(
        "games",
        `fields ${fields}; where id = (${ids.join(",")}) & ${extraWhere} & ${baseFilters()}; limit ${MAX_LIMIT};`,
        { revalidate: REVALIDATE.ranking },
      ),
    ),
  );
  return rankByPopularity(results.flat(), popularity, limit);
}

export async function getEmAlta(
  limit = 21,
  now: Date = new Date(),
  platform?: PlatformFilterArg,
): Promise<TrendingGame[]> {
  const raw = await rankedGames(
    withPlatform(`first_release_date >= ${recentCutoff(now)}`, platform),
    `${GAME_SUMMARY_FIELDS},artworks.image_id,screenshots.image_id`,
    limit,
    TRENDING_POPULARITY_PAGES,
  );
  return raw.map((r) => ({ ...mapGameSummary(r), heroUrl: heroImageUrl(r) }));
}

/** Acabaram de sair: lançados nos últimos 30 dias (até o fim de hoje), pelos mais jogados agora. */
export async function getAcabaramDeSair(
  limit = 24,
  now: Date = new Date(),
  platform?: PlatformFilterArg,
): Promise<GameSummary[]> {
  const end = releasedBy(now);
  const start = end - DAY_S - JUST_RELEASED_DAYS * DAY_S;
  const raw = await rankedGames(
    // As datas do IGDB ficam às 00:00 UTC: "< amanhã 00:00" é tudo o que já saiu até hoje.
    withPlatform(`first_release_date >= ${start} & first_release_date < ${end}`, platform),
    GAME_SUMMARY_FIELDS,
    limit,
    TRENDING_POPULARITY_PAGES,
  );
  return raw.map(mapGameSummary);
}

/** Em breve: lançamentos dos próximos 180 dias, dos mais aguardados (hypes) para os menos. */
export async function getEmBreve(
  limit = 24,
  now: Date = new Date(),
  platform?: PlatformFilterArg,
): Promise<UpcomingGame[]> {
  const start = releasedBy(now);
  const end = start + UPCOMING_DAYS * DAY_S;
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS},${RELEASE_FIELDS}; ` +
      `where ${withPlatform(`first_release_date >= ${start} & first_release_date <= ${end}`, platform)} & ${baseFilters()}; ` +
      `sort hypes desc; limit ${limit};`,
    { revalidate: REVALIDATE.ranking },
  );
  return raw.map((r) => ({ ...mapGameSummary(r), release: mapRelease(r) }));
}

/** Interesse mínimo (hypes no IGDB) para entrar no calendário: sem isso, são milhares de jogos desconhecidos. */
const CALENDAR_MIN_HYPES = 3;

/** Lançamentos de hoje até 6 meses, em ordem de data, para o calendário (até 500). */
export async function getCalendario(now: Date = new Date(), platform?: PlatformFilterArg): Promise<UpcomingGame[]> {
  const start = releasedBy(now) - DAY_S;
  const end = start + UPCOMING_DAYS * DAY_S;
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS},${RELEASE_FIELDS}; ` +
      `where ${withPlatform(`first_release_date >= ${start} & first_release_date <= ${end} & hypes >= ${CALENDAR_MIN_HYPES}`, platform)} & ${baseFilters()}; ` +
      `sort first_release_date asc; limit 500;`,
    { revalidate: REVALIDATE.ranking },
  );
  return raw.map((r) => ({ ...mapGameSummary(r), release: mapRelease(r) })).filter((g) => g.slug !== "");
}

/**
 * Em alta num estilo: os lançamentos recentes do estilo (candidatos), ordenados pela popularidade deles.
 * O caminho inverso (ranking geral filtrado pelo estilo) deixa quase todo estilo vazio.
 */
export async function getEmAltaDoEstilo(style: Style, limit = 20, now: Date = new Date(), extraWhere = ""): Promise<GameSummary[]> {
  const pages = await Promise.all(
    Array.from({ length: STYLE_CANDIDATE_PAGES }, (_, page) =>
      igdbQuery<{ id: number }>(
        "games",
        `fields ${GAME_SUMMARY_FIELDS}; where ${styleWhereClause(style)}${extraWhere ? ` & ${extraWhere}` : ""} & first_release_date >= ${recentCutoff(now)} & ` +
          `first_release_date <= ${releasedBy(now)} & ${baseFilters()}; sort first_release_date desc; ` +
          `limit ${MAX_LIMIT}; offset ${page * MAX_LIMIT};`,
        { revalidate: REVALIDATE.ranking },
      ),
    ),
  );
  const candidates = pages.flat();
  if (candidates.length === 0) return [];
  const popularity = await getPopularity({ gameIds: candidates.map((g) => g.id) });
  return rankByPopularity(candidates, popularity, limit).map(mapGameSummary);
}

/** Para jogar com amigos: cooperativos já lançados, pelos mais jogados agora. */
export async function getCooperativos(limit = 20, now: Date = new Date()): Promise<GameSummary[]> {
  const raw = await rankedGames(`game_modes = (3) & first_release_date < ${releasedBy(now)}`, GAME_SUMMARY_FIELDS, limit, 2);
  return raw.map(mapGameSummary);
}

export async function getSemprePopulares(limit = 20, now: Date = new Date()): Promise<GameSummary[]> {
  const raw = await rankedGames(`first_release_date < ${recentCutoff(now)}`, GAME_SUMMARY_FIELDS, limit, 1);
  return raw.map(mapGameSummary);
}

/** Os mais bem avaliados de sempre numa plataforma (só jogos com muitas avaliações, para a nota valer). */
export async function getMelhoresDaPlataforma(family: PlatformFamily, limit = 20, now: Date = new Date()): Promise<GameSummary[]> {
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; ` +
      `where ${withPlatform(`first_release_date < ${releasedBy(now)} & total_rating_count >= 100`, family)} & ${baseFilters()}; ` +
      `sort total_rating desc; limit ${limit};`,
    { revalidate: REVALIDATE.ranking },
  );
  return raw.map(mapGameSummary).filter((g) => g.slug !== "");
}

export type Franquia = { name: string; slug: string; main: GameSummary[]; others: GameSummary[] };

/** Avaliações mínimas para um jogo contar como "principal" da franquia (tira relançamentos obscuros e brindes). */
const FRANCHISE_MAIN_MIN_RATINGS = 10;
const SERIES_SLUG = GAME_SLUG;

/**
 * Os jogos de uma série em ordem de lançamento. Procura a coleção do IGDB (a série principal) pelo slug;
 * sem ela (ou sem jogos), a franquia (mais ampla). Principais: 10+ avaliações ou ainda não lançados.
 */
export async function getFranquia(slug: string, now: Date = new Date()): Promise<Franquia | null> {
  if (!SERIES_SLUG.test(slug) || slug.length > 120) return null;
  for (const [endpoint, field] of [["collections", "collections"], ["franchises", "franchises"]] as const) {
    const [series] = await igdbQuery<{ id?: number; name?: string; slug?: string }>(
      endpoint,
      `fields id,name,slug; where slug = "${slug}"; limit 1;`,
      { revalidate: REVALIDATE.game },
    );
    if (typeof series?.id !== "number" || !series.name) continue;
    const raw = await igdbQuery<{ first_release_date?: number; total_rating_count?: number }>(
      "games",
      `fields ${GAME_SUMMARY_FIELDS},total_rating_count; where ${field} = (${series.id}) & ${baseFilters()}; ` +
        `sort first_release_date asc; limit ${MAX_LIMIT};`,
      { revalidate: REVALIDATE.game },
    );
    const nowS = Math.floor(now.getTime() / 1000);
    const main: GameSummary[] = [];
    const others: GameSummary[] = [];
    for (const r of raw) {
      const g = mapGameSummary(r);
      if (g.slug === "") continue;
      const upcoming = typeof r.first_release_date === "number" && r.first_release_date > nowS;
      ((r.total_rating_count ?? 0) >= FRANCHISE_MAIN_MIN_RATINGS || upcoming ? main : others).push(g);
    }
    if (main.length + others.length === 0) continue;
    return { name: series.name, slug: series.slug ?? slug, main, others };
  }
  return null;
}

/** Avaliações mínimas no ranking do ano: com menos, jogos quase desconhecidos com nota 95+ tomam o topo. */
const BEST_OF_YEAR_MIN_RATINGS = 50;

/** Os mais bem avaliados lançados num ano (datas do IGDB em UTC), com avaliações suficientes para a nota valer. */
export async function getMelhoresDoAno(year: number, limit = 50): Promise<GameSummary[]> {
  const start = Date.UTC(year, 0, 1) / 1000;
  const end = Date.UTC(year + 1, 0, 1) / 1000;
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; ` +
      `where first_release_date >= ${start} & first_release_date < ${end} & total_rating_count >= ${BEST_OF_YEAR_MIN_RATINGS} & ${baseFilters()}; ` +
      `sort total_rating desc; limit ${limit};`,
    { revalidate: REVALIDATE.ranking },
  );
  return raw.map(mapGameSummary).filter((g) => g.slug !== "");
}

export async function getJogosDoEstilo(
  style: Style,
  sort: StyleSort,
  page: number,
  now: Date = new Date(),
  filters: SearchFilters | null = null,
): Promise<StylePage> {
  const offset = (page - 1) * PAGE_SIZE;
  // Filtros da página do estilo: os mesmos da busca, com o estilo já fixo (não repete).
  let extra = "";
  if (filters) {
    const gp = await idFiltersWhere(filters);
    if (gp === null) return { games: [], hasMore: false };
    extra = [filtersWhere({ ...filters, style: null }, now), gp].filter(Boolean).join(" & ");
  }
  const extraClause = extra ? ` & ${extra}` : "";

  if (sort === "em-alta") {
    const all = await getEmAltaDoEstilo(style, MAX_LIMIT * STYLE_CANDIDATE_PAGES, now, extra);
    return { games: all.slice(offset, offset + PAGE_SIZE), hasMore: all.length > offset + PAGE_SIZE };
  }

  const order =
    sort === "melhores"
      ? { where: `total_rating_count >= ${MIN_RATING_COUNT}`, sort: "total_rating desc" }
      : { where: `first_release_date <= ${releasedBy(now)}`, sort: "first_release_date desc" };

  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; where ${styleWhereClause(style)}${extraClause} & ${order.where} & ${baseFilters()}; ` +
      `sort ${order.sort}; limit ${PAGE_SIZE + 1}; offset ${offset};`,
    { revalidate: REVALIDATE.game },
  );
  return { games: raw.slice(0, PAGE_SIZE).map(mapGameSummary), hasMore: raw.length > PAGE_SIZE };
}

const RELEASED_BATCH = 200;

/** Dos slugs dados, os que saíram entre `from` e `to` (segundos) com dia exato — para os avisos de lançamento. */
/** Lançamentos entre `from` e `to` (segundos) nos gêneros dados, bem avaliados ou esperados; os mais esperados primeiro. */
export async function getLancamentosDosEstilos(genreIds: number[], from: number, to: number): Promise<GameSummary[]> {
  if (genreIds.length === 0) return [];
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; where first_release_date >= ${from} & first_release_date <= ${to} & genres = (${genreIds.join(",")}) & ` +
      `(aggregated_rating >= 75 | hypes >= 20) & ${baseFilters()}; sort hypes desc; limit 100;`,
    { revalidate: 3600 },
  );
  return raw.map(mapGameSummary).filter((g) => g.slug !== "");
}

export async function getLancadosEntre(
  slugs: string[],
  from: number,
  to: number,
): Promise<{ slug: string; name: string; coverUrl: string | null; timestamp: number }[]> {
  const batches: string[][] = [];
  for (let i = 0; i < slugs.length; i += RELEASED_BATCH) batches.push(slugs.slice(i, i + RELEASED_BATCH));
  const pages = await Promise.all(
    batches.map((batch) =>
      igdbQuery<unknown>(
        "games",
        `fields ${GAME_SUMMARY_FIELDS},${RELEASE_FIELDS}; ` +
          `where slug = (${batch.map((s) => `"${escapeApicalypse(s)}"`).join(",")}) & first_release_date >= ${from} & first_release_date <= ${to}; ` +
          `limit ${RELEASED_BATCH};`,
        { revalidate: 3600 },
      ),
    ),
  );
  return pages.flat().flatMap((raw) => {
    const release = mapRelease(raw);
    const game = mapGameSummary(raw);
    if (release.precision !== "day" || release.timestamp === null || !game.slug) return [];
    return [{ slug: game.slug, name: game.name, coverUrl: game.coverUrl, timestamp: release.timestamp }];
  });
}

type JogoBase = ReturnType<typeof mapGameDetail>;

async function loadJogoBase(slug: string): Promise<JogoBase | null> {
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_DETAIL_FIELDS}; where slug = "${escapeApicalypse(slug)}"; limit 1;`,
    { revalidate: REVALIDATE.game },
  );
  return raw.length ? mapGameDetail(raw[0], findStyle) : null;
}

/**
 * O básico do jogo (uma consulta): nome, resumo, mídia, lojas. Serve para a página começar a traduzir
 * o resumo enquanto `getJogo` ainda busca franquia, estúdio e tempo para zerar.
 */
export const getJogoBase = shareInFlight(loadJogoBase, (slug) => slug);

async function loadJogo(slug: string): Promise<GameDetail | null> {
  const game = await getJogoBase(slug);
  if (!game) return null;

  // Jogos que já aparecem nos extras (expansões, DLCs, remakes) não se repetem nas fileiras.
  const { expansions, dlcs, remakes } = game.extras;
  const excluded = new Set([game.id, ...[...expansions, ...dlcs, ...remakes].map((g) => g.id)]);

  // As três consultas extras começam juntas; a falha de uma não derruba as outras nem a página.
  const [timeToBeat, franchise, studio] = await Promise.allSettled([
    getTempoParaZerar(game.id),
    game.series ? getJogosDaSerie(game.series, game.id) : Promise.resolve([]),
    game.developerId !== null ? getJogosDoEstudio(game.developerId, game.id) : Promise.resolve([]),
  ]);
  const franchiseGames = (franchise.status === "fulfilled" ? franchise.value : []).filter((g) => !excluded.has(g.id));
  const inFranchise = new Set(franchiseGames.map((g) => g.id));
  const studioGames = (studio.status === "fulfilled" ? studio.value : []).filter(
    (g) => !excluded.has(g.id) && !inFranchise.has(g.id),
  );

  return {
    ...game,
    timeToBeat: timeToBeat.status === "fulfilled" ? timeToBeat.value : null,
    franchiseGames,
    studioGames,
  };
}

/**
 * Detalhe do jogo. O título e o corpo da página pedem o mesmo jogo ao mesmo tempo; como o IGDB é
 * consultado por POST (que o Next não junta sozinho), os pedidos iguais em andamento dividem as consultas.
 */
export const getJogo = shareInFlight(loadJogo, (slug) => slug);

const RELATED_LIMIT = 20;

/** Outros jogos da mesma franquia (ou coleção), do lançamento mais recente para o mais antigo. */
async function getJogosDaSerie(series: SeriesRef, gameId: number): Promise<GameSummary[]> {
  const field = series.kind === "franchise" ? "franchises" : "collections";
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; where ${field} = (${series.id}) & id != ${gameId} & ${baseFilters()}; ` +
      `sort first_release_date desc; limit ${RELATED_LIMIT};`,
    { revalidate: REVALIDATE.game },
  );
  return raw.map(mapGameSummary).filter((g) => g.slug !== "");
}

/** Outros jogos do mesmo estúdio (desenvolvedor), dos mais populares para os menos. */
async function getJogosDoEstudio(companyId: number, gameId: number): Promise<GameSummary[]> {
  // Em duas etapas: no filtro direto em games, "company = X" e "developer = true" podem casar com
  // entradas diferentes (ex.: a empresa só publicou e outra desenvolveu). Aqui as duas valem para a mesma entrada.
  const involved = await igdbQuery<{ game?: number }>(
    "involved_companies",
    `fields game; where company = ${companyId} & developer = true; sort id desc; limit 500;`,
    { revalidate: REVALIDATE.game },
  );
  const ids = [...new Set(involved.flatMap((i) => (typeof i.game === "number" ? [i.game] : [])))];
  if (ids.length === 0) return [];
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; where id = (${ids.join(",")}) & id != ${gameId} & ${baseFilters()}; ` +
      `sort total_rating_count desc; limit ${RELATED_LIMIT};`,
    { revalidate: REVALIDATE.game },
  );
  return raw.map(mapGameSummary).filter((g) => g.slug !== "");
}

/** Tempo para zerar do IGDB. Se a consulta falhar, a página do jogo aparece sem essa parte. */
async function getTempoParaZerar(gameId: number): Promise<TimeToBeat | null> {
  try {
    const raw = await igdbQuery<unknown>(
      "game_time_to_beats",
      `fields hastily,normally,completely,count; where game_id = ${gameId}; limit 1;`,
      { revalidate: REVALIDATE.game },
    );
    return mapTimeToBeat(raw[0]);
  } catch {
    return null;
  }
}

const EXPLORE_PAGE = 30;

/** Busca com filtros combinados. Com texto, junta a busca do IGDB com "nome contém" (ver buscaTexto.ts). */
const MICROSOFT_SOURCE = 11;

/** Ids do IGDB dos jogos do Game Pass (pelo id da Microsoft Store). */
async function getGamePassGameIds(): Promise<number[]> {
  const bigIds = await getGamePassIds();
  const pages = await Promise.all(
    chunks(bigIds, MAX_LIMIT).map((list) =>
      igdbQuery<{ game?: unknown }>(
        "external_games",
        `fields game; where external_game_source = ${MICROSOFT_SOURCE} & uid = (${list.map((id) => `"${id}"`).join(",")}); limit ${MAX_LIMIT};`,
        { revalidate: REVALIDATE.ranking },
      ),
    ),
  );
  return [...new Set(pages.flat().flatMap((e) => (typeof e.game === "number" && Number.isInteger(e.game) ? [e.game] : [])))];
}

/** Mínimo de registros no IGDB para confiar no tempo para zerar de um jogo. */
const MIN_TTB_COUNT = 2;
const SHORT_PAGES = 2;

/** Ids dos jogos com história principal até `hours` horas (os com mais registros primeiro, até 1.000). */
async function getShortGameIds(hours: number): Promise<number[]> {
  const pages = await Promise.all(
    Array.from({ length: SHORT_PAGES }, (_, page) =>
      igdbQuery<{ game_id?: unknown }>(
        "game_time_to_beats",
        `fields game_id; where hastily > 0 & hastily <= ${hours * 3600} & count >= ${MIN_TTB_COUNT}; sort count desc; limit ${MAX_LIMIT}; offset ${page * MAX_LIMIT};`,
        { revalidate: REVALIDATE.ranking },
      ),
    ),
  );
  return [...new Set(pages.flat().flatMap((e) => (typeof e.game_id === "number" && Number.isInteger(e.game_id) ? [e.game_id] : [])))];
}

/**
 * Filtros que viram lista de ids (Game Pass e duração): "" sem eles; `null` quando não sobra jogo nenhum
 * (lista fora do ar ou vazia), para a consulta nem acontecer.
 */
async function idFiltersWhere(f: SearchFilters): Promise<string | null> {
  const parts: string[] = [];
  if (f.gamePass) {
    const ids = await getGamePassGameIds();
    if (ids.length === 0) return null;
    parts.push(`id = (${ids.join(",")})`);
  }
  if (f.maxHours) {
    const ids = await getShortGameIds(f.maxHours);
    if (ids.length === 0) return null;
    parts.push(`id = (${ids.join(",")})`);
  }
  return parts.join(" & ");
}

/** Tempo da história principal (ou extras, ou 100%, quando faltam) de vários jogos, em segundos, por id; tempos em ordem como no cartão. */
export async function getTemposParaZerar(ids: number[]): Promise<Record<number, number>> {
  const list = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))].slice(0, MAX_LIMIT);
  if (list.length === 0) return {};
  const raw = await igdbQuery<{ game_id?: unknown; hastily?: unknown; normally?: unknown; completely?: unknown }>(
    "game_time_to_beats",
    `fields game_id,hastily,normally,completely; where game_id = (${list.join(",")}); limit ${MAX_LIMIT};`,
    { revalidate: REVALIDATE.game },
  );
  const out: Record<number, number> = {};
  for (const r of raw) {
    const t = mapTimeToBeat(r);
    const time = t ? (t.hastily ?? t.normally ?? t.completely) : null;
    if (typeof r.game_id === "number" && time) out[r.game_id] = time;
  }
  return out;
}

/** Candidatos do Clube do jogo do mês: dá para zerar no mês (até 15 h), nota 80+ e conhecidos (50+ avaliações). */
export async function getCandidatosClube(): Promise<GameSummary[]> {
  const ids = await getShortGameIds(15);
  if (ids.length === 0) return [];
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; where id = (${ids.join(",")}) & total_rating >= 80 & total_rating_count >= 50 & ${baseFilters()}; ` +
      `sort total_rating_count desc; limit 200;`,
    { revalidate: REVALIDATE.ranking },
  );
  return raw.map(mapGameSummary).filter((g) => g.slug !== "");
}

/** Baralho do Match de jogos: os jogos bem avaliados mais conhecidos, todos com capa. */
export async function getBaralhoMatch(): Promise<GameSummary[]> {
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; where total_rating >= 75 & total_rating_count >= 150 & cover != null & ${baseFilters()}; ` +
      `sort total_rating_count desc; limit 500;`,
    { revalidate: REVALIDATE.game },
  );
  return raw.map(mapGameSummary).filter((g) => g.slug !== "" && g.coverUrl !== null);
}

const SIMILAR_FIELDS = [
  "name,slug",
  "similar_games.name,similar_games.slug,similar_games.cover.image_id,similar_games.first_release_date",
  "similar_games.total_rating,similar_games.genres.id,similar_games.genres.name,similar_games.themes",
  "similar_games.game_type,similar_games.version_parent,similar_games.platforms.id,similar_games.platforms.platform_family",
].join(",");

/** Os "jogos parecidos" do IGDB de cada jogo dado (pelo slug), com o nome do jogo de origem. */
export async function getParecidos(slugs: string[]): Promise<{ source: string; similar: GameSummary[] }[]> {
  if (slugs.length === 0) return [];
  const raw = await igdbQuery<{ name?: unknown; similar_games?: unknown }>(
    "games",
    `fields ${SIMILAR_FIELDS}; where slug = (${slugs.map((s) => `"${escapeApicalypse(s)}"`).join(",")}); limit ${slugs.length};`,
    { revalidate: REVALIDATE.game },
  );
  return raw.map((r) => ({
    source: typeof r.name === "string" ? r.name : "",
    similar: (Array.isArray(r.similar_games) ? r.similar_games : [])
      .filter(passesCommonFilters)
      .map(mapGameSummary)
      .filter((g) => g.slug !== ""),
  }));
}

/** "Curtinhos e bem avaliados": história principal até 10 h, nota 80+ com pelo menos 20 avaliações. */
export async function getCurtosBemAvaliados(limit = 20): Promise<GameSummary[]> {
  const ids = await getShortGameIds(10);
  if (ids.length === 0) return [];
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; where id = (${ids.join(",")}) & total_rating >= 80 & total_rating_count >= 20 & ${baseFilters()}; ` +
      `sort total_rating_count desc; limit ${limit};`,
    { revalidate: REVALIDATE.ranking },
  );
  return raw.map(mapGameSummary).filter((g) => g.slug !== "");
}

export async function explorarJogos(
  f: SearchFilters,
  now: Date = new Date(),
): Promise<{ games: GameSummary[]; hasMore: boolean }> {
  const gp = await idFiltersWhere(f);
  if (gp === null) return { games: [], hasMore: false };
  const where = [filtersWhere(f, now), gp];
  let sort = "";
  if (!f.q) {
    if (f.sort === "nota") {
      where.push("total_rating_count >= 5");
      sort = "sort total_rating desc; ";
    } else if (f.sort === "recentes") {
      where.push(`first_release_date <= ${releasedBy(now)}`);
      sort = "sort first_release_date desc; ";
    } else {
      sort = "sort total_rating_count desc; ";
    }
  }
  const term = escapeApicalypse(f.q);
  const conditions = [...where.filter(Boolean), baseFilters()].join(" & ");
  if (term) {
    // Com texto: as duas consultas juntas, ordenadas aqui, e a página recortada da lista juntada.
    const ranked = await textSearch(term, conditions, TEXT_SEARCH_LIMIT);
    const start = EXPLORE_PAGE * (f.page - 1);
    const games = ranked.slice(start, start + EXPLORE_PAGE).map(mapGameSummary).filter((g) => g.slug !== "");
    return { games, hasMore: ranked.length > start + EXPLORE_PAGE };
  }
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; where ${conditions}; ${sort}limit ${EXPLORE_PAGE + 1}; offset ${EXPLORE_PAGE * (f.page - 1)};`,
    { revalidate: REVALIDATE.search },
  );
  const games = raw.map(mapGameSummary).filter((g) => g.slug !== "");
  return { games: games.slice(0, EXPLORE_PAGE), hasMore: raw.length > EXPLORE_PAGE };
}

/** Recomendados num estilo (gênero do IGDB): bem avaliados, fora da lista (até 200 slugs excluídos), mais conhecidos primeiro. */
export async function getRecomendados(genreId: number, exclude: string[], limit = 12): Promise<GameSummary[]> {
  const out = exclude.map(escapeApicalypse).filter(Boolean).slice(0, 200);
  const notIn = out.length > 0 ? ` & slug != (${out.map((s) => `"${s}"`).join(",")})` : "";
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; where genres = (${genreId}) & total_rating >= 75 & total_rating_count >= 20${notIn} & ${baseFilters()}; ` +
      `sort total_rating_count desc; limit ${limit};`,
    { revalidate: REVALIDATE.game },
  );
  return raw.map(mapGameSummary).filter((g) => g.slug !== "");
}

/** Gosto da pessoa: estilos (genres do IGDB) mais comuns nos jogos dela e os jogos a não sortear. */
export type Taste = { genreIds: number[]; exclude: string[] };

/** Aventura (31) e Indie (32) estão em quase todo jogo: só contam quando não há outro estilo. */
const GENERIC_GENRES = new Set([31, 32]);

/** Os 3 estilos que mais se repetem nos jogos salvos ou vistos (empate: o que apareceu antes). */
export async function gostoDosJogos(slugs: string[]): Promise<Taste> {
  const list = slugs.map(escapeApicalypse).filter(Boolean).slice(0, 30);
  if (list.length === 0) return { genreIds: [], exclude: [] };
  const raw = await igdbQuery<{ genres?: unknown }>(
    "games",
    `fields slug,genres; where slug = (${list.map((s) => `"${s}"`).join(",")}); limit 30;`,
    { revalidate: REVALIDATE.game },
  );
  const count = new Map<number, number>();
  for (const g of raw) {
    for (const id of Array.isArray(g.genres) ? g.genres : []) {
      if (typeof id === "number" && Number.isInteger(id)) count.set(id, (count.get(id) ?? 0) + 1);
    }
  }
  const ranked = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const specific = ranked.filter((id) => !GENERIC_GENRES.has(id));
  return { genreIds: (specific.length > 0 ? specific : ranked).slice(0, 3), exclude: list };
}

/**
 * "Me surpreenda": sorteia um entre os até 500 jogos mais populares que batem com os filtros.
 * Sem filtro nenhum, sorteia entre os bem avaliados (nota 75+ com pelo menos 20 avaliações).
 * Com o gosto da pessoa, sorteia entre os estilos dela (ver `gostoDosJogos`).
 */
export async function sortearJogo(
  f: SearchFilters,
  now: Date = new Date(),
  random: () => number = Math.random,
  taste?: Taste,
): Promise<string | null> {
  const gp = await idFiltersWhere(f);
  if (gp === null) return null;
  const where = [filtersWhere(f, now), gp].filter(Boolean);
  if (taste && taste.genreIds.length > 0) {
    where.push("total_rating >= 70 & total_rating_count >= 10");
    if (taste.exclude.length > 0) where.push(`slug != (${taste.exclude.map((s) => `"${s}"`).join(",")})`);
    // Primeiro jogos com os dois estilos principais juntos; sem nenhum, qualquer um dos três.
    const ids = taste.genreIds;
    if (ids.length >= 2) {
      const both = await drawSlug(f, [...where, `genres = [${ids.slice(0, 2).join(",")}]`], random);
      if (both) return both;
    }
    return drawSlug(f, [...where, `genres = (${ids.join(",")})`], random);
  }
  if (where.length === 0 && !f.q) where.push("total_rating >= 75 & total_rating_count >= 20");
  return drawSlug(f, where, random);
}

async function drawSlug(f: SearchFilters, where: string[], random: () => number): Promise<string | null> {
  const term = escapeApicalypse(f.q);
  const search = term ? `search "${term}"; ` : "";
  const sort = term ? "" : "sort total_rating_count desc; ";
  const raw = await igdbQuery<{ slug?: unknown }>(
    "games",
    `${search}fields slug; where ${[...where, baseFilters()].join(" & ")}; ${sort}limit 500;`,
    { revalidate: REVALIDATE.search },
  );
  const slugs = raw.map((g) => g.slug).filter((x): x is string => typeof x === "string" && x !== "");
  if (slugs.length === 0) return null;
  return slugs[Math.min(slugs.length - 1, Math.floor(random() * slugs.length))];
}

/** Campos das lojas (para os preços). */
const STORE_FIELDS = "websites.type,websites.url,external_games.uid,external_games.external_game_source,external_games.url";
const STEAM_SOURCE = 1;

/**
 * Jogos com os ids das lojas, para conferir preços: os ids do IGDB mais os jogos achados pelo id da Steam.
 * Uma consulta para os ids da Steam e outra para os jogos (até 500).
 */
export async function getJogosComLojas(gameIds: number[], steamAppIds: number[]): Promise<{ game: GameSummary; storeIds: StoreIds }[]> {
  const ids = new Set(gameIds.filter((n) => Number.isInteger(n) && n > 0));
  const steam = steamAppIds.filter((n) => Number.isInteger(n) && n > 0).slice(0, 100);
  if (steam.length > 0) {
    const ext = await igdbQuery<{ game?: unknown }>(
      "external_games",
      `fields game; where external_game_source = ${STEAM_SOURCE} & uid = (${steam.map((n) => `"${n}"`).join(",")}); limit 100;`,
      { revalidate: REVALIDATE.game },
    );
    for (const e of ext) if (typeof e.game === "number" && Number.isInteger(e.game)) ids.add(e.game);
  }
  const list = [...ids].slice(0, 500);
  if (list.length === 0) return [];
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS},${STORE_FIELDS}; where id = (${list.join(",")}) & ${baseFilters()}; limit 500;`,
    { revalidate: REVALIDATE.game },
  );
  return raw.map((r) => ({ game: mapGameSummary(r), storeIds: mapStoreIds(r) }));
}

/** Jogos da lista compartilhada: uma consulta só, na ordem dos slugs (os que sumiram ficam de fora). */
export async function getJogosPorSlugs(slugs: string[]): Promise<GameSummary[]> {
  const list = slugs.map(escapeApicalypse).filter(Boolean).slice(0, 100);
  if (list.length === 0) return [];
  const raw = await igdbQuery<unknown>(
    "games",
    `fields ${GAME_SUMMARY_FIELDS}; where slug = (${list.map((s) => `"${s}"`).join(",")}) & themes != (42); limit 100;`,
    { revalidate: REVALIDATE.game },
  );
  const bySlug = new Map(raw.map(mapGameSummary).map((g) => [g.slug, g]));
  return list.flatMap((s) => bySlug.get(s) ?? []);
}

export async function buscarJogos(q: string, limit = 8): Promise<GameSummary[]> {
  const term = escapeApicalypse(q);
  if (term.length < 2) return [];
  const ranked = await textSearch(term, baseFilters(), 50);
  return ranked.slice(0, limit).map(mapGameSummary);
}

/** Até quantos jogos cada consulta de texto traz (a página /busca recorta daí). */
const TEXT_SEARCH_LIMIT = 150;

/** Busca do IGDB (palavras inteiras, apelidos) + "nome contém" (pedaços), juntas; se uma falhar, fica a outra. */
async function textSearch(term: string, where: string, limit: number): Promise<TextRow[]> {
  const fields = `${GAME_SUMMARY_FIELDS},${POPULARITY_FIELD}`;
  const [bySearch, byName] = await Promise.allSettled([
    igdbQuery<TextRow>("games", `search "${term}"; fields ${fields}; where ${where}; limit ${limit};`, { revalidate: REVALIDATE.search }),
    igdbQuery<TextRow>("games", nameContainsQuery(term, GAME_SUMMARY_FIELDS, where, limit), { revalidate: REVALIDATE.search }),
  ]);
  if (bySearch.status === "rejected" && byName.status === "rejected") throw bySearch.reason;
  const ranked = rankTextResults(term, bySearch.status === "fulfilled" ? bySearch.value : [], byName.status === "fulfilled" ? byName.value : []);
  if (hasKnownWordStart(term, ranked)) return ranked;
  // Nenhum jogo conhecido começa pelo texto: a pessoa pode ter escrito como ouve ("ioei" → Yōtei).
  const bySound = await soundSearch(term, where, fields, ranked).catch(() => []);
  return mergeSoundResults(term, ranked, bySound);
}

/** Mais avaliados guardados para a busca por som (4 páginas = 2.000), além dos em alta. */
const SOUND_RATED_PAGES = 4;
const SOUND_TRENDING_PAGES = 3;
const SOUND_LIMIT = 10;
const SOUND_FIELDS = "id,name,total_rating_count";

type SoundRow = { id?: unknown; name?: unknown; total_rating_count?: unknown };

const toSoundEntries = (rows: SoundRow[]): SoundEntry[] =>
  rows.flatMap((r) =>
    typeof r.id === "number" && typeof r.name === "string"
      ? [{ id: r.id, name: r.name, pop: typeof r.total_rating_count === "number" ? r.total_rating_count : 0 }]
      : [],
  );

/** Nomes dos jogos mais conhecidos e dos em alta: onde a busca por som procura. Guardado por um dia. */
async function getSoundIndex(): Promise<SoundEntry[]> {
  const opts = { revalidate: REVALIDATE.game };
  const [rated, popularity] = await Promise.all([
    Promise.all(
      Array.from({ length: SOUND_RATED_PAGES }, (_, page) =>
        igdbQuery<SoundRow>(
          "games",
          `fields ${SOUND_FIELDS}; where ${baseFilters()} & total_rating_count > 0; sort total_rating_count desc; limit ${MAX_LIMIT}; offset ${page * MAX_LIMIT};`,
          opts,
        ),
      ),
    ),
    getPopularity({ pages: SOUND_TRENDING_PAGES }).catch(() => new Map<number, number>()),
  ]);
  // Páginas podem se repetir se a ordem mudar entre uma consulta e outra.
  const byId = new Map(toSoundEntries(rated.flat()).map((e) => [e.id, e]));
  const entries = [...byId.values()];
  const known = new Set(byId.keys());
  const missing = [...popularity.keys()].filter((id) => !known.has(id));
  const trending = await Promise.all(
    chunks(missing, MAX_LIMIT).map((ids) =>
      igdbQuery<SoundRow>("games", `fields ${SOUND_FIELDS}; where id = (${ids.join(",")}) & ${baseFilters()}; limit ${MAX_LIMIT};`, opts),
    ),
  );
  const hot = (e: SoundEntry): SoundEntry => (popularity.has(e.id) ? { ...e, hot: true } : e);
  return [...entries, ...toSoundEntries(trending.flat())].map(hot);
}

/** Jogos cujo nome soa como o texto (fora os já achados), na ordem do mais parecido, respeitando os filtros. */
async function soundSearch(term: string, where: string, fields: string, already: TextRow[]): Promise<TextRow[]> {
  const seen = new Set(already.map((r) => r.id));
  const ids = matchBySound(term, await getSoundIndex(), SOUND_LIMIT).filter((id) => !seen.has(id));
  if (ids.length === 0) return [];
  const rows = await igdbQuery<TextRow>("games", `fields ${fields}; where id = (${ids.join(",")}) & ${where}; limit ${ids.length};`, {
    revalidate: REVALIDATE.search,
  });
  const order = new Map(ids.map((id, i) => [id, i]));
  return [...rows].sort((a, b) => (order.get(a.id as number) ?? 0) - (order.get(b.id as number) ?? 0));
}

const STEAM_IMPORT_MAX = 2000;

/** Jogos do catálogo achados pelo appid da Steam (importação da biblioteca): appid → jogo. */
export async function getJogosPorSteamIds(appIds: number[]): Promise<Map<number, GameSummary>> {
  const ids = [...new Set(appIds.filter((n) => Number.isInteger(n) && n > 0))].slice(0, STEAM_IMPORT_MAX);
  const out = new Map<number, GameSummary>();
  if (ids.length === 0) return out;
  const gameOf = new Map<number, number>();
  for (let i = 0; i < ids.length; i += MAX_LIMIT) {
    const chunk = ids.slice(i, i + MAX_LIMIT);
    const ext = await igdbQuery<{ game?: unknown; uid?: unknown }>(
      "external_games",
      `fields game,uid; where external_game_source = ${STEAM_SOURCE} & uid = (${chunk.map((n) => `"${n}"`).join(",")}); limit ${MAX_LIMIT};`,
      { revalidate: REVALIDATE.game },
    );
    for (const e of ext) {
      const appid = Number(e.uid);
      if (typeof e.game === "number" && Number.isInteger(appid) && !gameOf.has(appid)) gameOf.set(appid, e.game);
    }
  }
  const gameIds = [...new Set(gameOf.values())];
  const games = new Map<number, GameSummary>();
  for (let i = 0; i < gameIds.length; i += MAX_LIMIT) {
    const raw = await igdbQuery<unknown>(
      "games",
      `fields ${GAME_SUMMARY_FIELDS}; where id = (${gameIds.slice(i, i + MAX_LIMIT).join(",")}) & ${baseFilters()}; limit ${MAX_LIMIT};`,
      { revalidate: REVALIDATE.game },
    );
    for (const r of raw) {
      const g = mapGameSummary(r);
      games.set(g.id, g);
    }
  }
  for (const [appid, gameId] of gameOf) {
    const g = games.get(gameId);
    if (g) out.set(appid, g);
  }
  return out;
}
