// Funções puras que transformam campos crus do IGDB nos dados da página do jogo.
// Os valores (tipos de site, formatos de data, perspectivas) foram conferidos no IGDB em 2026-12-21.
import { isAdult, mapGameSummary } from "./mappers";
import { GAME_SLUG } from "./slug";
import type {
  GameExtras,
  GameSummary,
  GameVideo,
  OfficialLink,
  Ratings,
  RatingScore,
  ReleaseInfo,
  SeriesRef,
  StoreId,
  StoreLink,
} from "./types";

type Raw = Record<string, unknown>;
const list = (raw: unknown, key: string): Raw[] => {
  const v = (raw as Raw | null | undefined)?.[key];
  return Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as Raw[]) : [];
};
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const text = (v: unknown): string | null => (typeof v === "string" && v.trim().length > 0 ? v.trim() : null);

// ---------- Lançamento ----------

const PRECISION_BY_FORMAT: Record<number, ReleaseInfo["precision"]> = {
  0: "day",
  1: "month",
  2: "year",
  3: "quarter",
  4: "quarter",
  5: "quarter",
  6: "quarter",
  7: "tbd",
};

const TBD: ReleaseInfo = { timestamp: null, year: null, month: null, quarter: null, precision: "tbd" };

function fromEntry(entry: Raw, fallbackTimestamp: number | null): ReleaseInfo {
  const format = num(entry.date_format) ?? 0;
  const precision = PRECISION_BY_FORMAT[format] ?? "day";
  const timestamp = num(entry.date) ?? fallbackTimestamp;
  const date = timestamp !== null ? new Date(timestamp * 1000) : null;
  const year = num(entry.y) ?? (date ? date.getUTCFullYear() : null);
  const month = num(entry.m) ?? (date ? date.getUTCMonth() + 1 : null);
  if (precision === "tbd" || year === null) return TBD;
  return {
    timestamp,
    year,
    month: precision === "day" || precision === "month" ? month : null,
    quarter: precision === "quarter" ? ((format - 2) as 1 | 2 | 3 | 4) : null,
    precision,
  };
}

/** Qual data de lançamento vale e com que precisão (regras da especificação, seção 1). */
export function mapRelease(raw: unknown): ReleaseInfo {
  const first = num((raw as Raw | null | undefined)?.first_release_date);
  const dates = list(raw, "release_dates");
  if (first !== null) {
    const match = dates.find((d) => num(d.date) === first);
    return fromEntry(match ?? { date: first, date_format: 0 }, first);
  }
  const withDate = dates.filter((d) => num(d.date) !== null).sort((a, b) => num(a.date)! - num(b.date)!);
  if (withDate.length) return fromEntry(withDate[0], null);
  const withYear = dates.filter((d) => num(d.y) !== null).sort((a, b) => num(a.y)! - num(b.y)!);
  if (withYear.length) return fromEntry(withYear[0], null);
  return TBD;
}

// ---------- Notas ----------

function score(value: unknown, count: unknown): RatingScore | null {
  const s = num(value);
  const c = num(count);
  return s !== null && c !== null && c > 0 ? { score: Math.round(s), count: c } : null;
}

export function mapRatings(raw: unknown): Ratings {
  const r = (raw ?? {}) as Raw;
  return { critics: score(r.aggregated_rating, r.aggregated_rating_count), players: score(r.rating, r.rating_count) };
}

// ---------- Lojas e links oficiais ----------

// Ordem de exibição das lojas e o tipo (website_types) de cada uma.
const STORES: { store: StoreId; label: string; types: number[] }[] = [
  { store: "steam", label: "Steam", types: [13] },
  { store: "epic", label: "Epic Games Store", types: [16] },
  { store: "gog", label: "GOG", types: [17] },
  { store: "playstation", label: "PlayStation Store", types: [23] },
  { store: "xbox", label: "Xbox", types: [22] },
  { store: "nintendo", label: "Nintendo eShop", types: [24] },
  { store: "google-play", label: "Google Play", types: [12] },
  { store: "app-store", label: "App Store", types: [10, 11] },
  { store: "itch", label: "itch.io", types: [15] },
];

function safeUrl(v: unknown): string | null {
  const url = text(v);
  if (!url) return null;
  try {
    return new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/** Troca o idioma "/en-us/" pelo brasileiro, respeitando a caixa ("/en-US/" vira "/pt-BR/"). */
function brazilianStoreUrl(url: string): string {
  return url.replace(/\/en-us\//i, (m) => (m === "/en-US/" ? "/pt-BR/" : "/pt-br/"));
}

function websites(raw: unknown): { type: number; url: string }[] {
  return list(raw, "websites").flatMap((w) => {
    const type = num(w.type);
    const url = safeUrl(w.url);
    return type !== null && url ? [{ type, url }] : [];
  });
}

export function mapStores(raw: unknown): StoreLink[] {
  const sites = websites(raw);
  return STORES.flatMap(({ store, label, types }) => {
    const found = sites.find((s) => types.includes(s.type));
    if (!found) return [];
    const url = store === "playstation" || store === "xbox" ? brazilianStoreUrl(found.url) : found.url;
    return [{ store, label, url }];
  });
}

const OFFICIAL: { kind: OfficialLink["kind"]; label: string; type: number }[] = [
  { kind: "site", label: "Site oficial", type: 1 },
  { kind: "discord", label: "Discord", type: 18 },
];

export function mapOfficialLinks(raw: unknown): OfficialLink[] {
  const sites = websites(raw);
  return OFFICIAL.flatMap(({ kind, label, type }) => {
    const found = sites.find((s) => s.type === type);
    return found ? [{ kind, label, url: found.url }] : [];
  });
}

// ---------- Perspectiva e motor ----------

const PERSPECTIVES: Record<number, string> = {
  1: "Primeira pessoa",
  2: "Terceira pessoa",
  3: "Visão de cima / isométrica",
  4: "Visão lateral",
  5: "Texto",
  6: "Sonoro",
  7: "Realidade virtual",
};

export function mapPerspectives(raw: unknown): string[] {
  return list(raw, "player_perspectives").flatMap((p) => {
    const id = num(p.id);
    return id !== null && PERSPECTIVES[id] ? [PERSPECTIVES[id]] : [];
  });
}

export function mapEngines(raw: unknown): string[] {
  return list(raw, "game_engines").flatMap((e) => {
    const name = text(e.name);
    return name ? [name] : [];
  });
}

// ---------- Vídeos ----------

const VIDEO_LABEL: Record<string, string> = {
  Trailer: "Trailer",
  "Gameplay Trailer": "Gameplay",
  "Gameplay Video": "Gameplay",
  "Announcement Trailer": "Anúncio",
  Teaser: "Teaser",
  "Launch Trailer": "Lançamento",
  "Release Date Trailer": "Data de lançamento",
  "Dev Diary": "Diário de desenvolvimento",
  "Cinematic Trailer": "Cinemático",
  "Game Intro": "Abertura",
  "Accolades Trailer": "Elogios da crítica",
  "Early Access Trailer": "Acesso antecipado",
};

const VIDEO_ORDER = [
  "Anúncio",
  "Trailer",
  "Gameplay",
  "Lançamento",
  "Data de lançamento",
  "Teaser",
  "Cinemático",
  "Elogios da crítica",
  "Acesso antecipado",
  "Diário de desenvolvimento",
  "Abertura",
  "Vídeo",
];

const MAX_VIDEOS = 8;

export function mapVideos(raw: unknown): GameVideo[] {
  const seen = new Set<string>();
  const videos = list(raw, "videos").flatMap((v) => {
    const videoId = text(v.video_id);
    if (!videoId || seen.has(videoId)) return [];
    seen.add(videoId);
    const name = text(v.name);
    return [{ videoId, base: (name && VIDEO_LABEL[name]) || "Vídeo" }];
  });
  // Ordena pelo tipo (sort estável mantém a ordem do IGDB dentro do mesmo tipo) e numera repetidos.
  videos.sort((a, b) => VIDEO_ORDER.indexOf(a.base) - VIDEO_ORDER.indexOf(b.base));
  const counts = new Map<string, number>();
  return videos.slice(0, MAX_VIDEOS).map(({ videoId, base }) => {
    const n = (counts.get(base) ?? 0) + 1;
    counts.set(base, n);
    return { videoId, label: n === 1 ? base : `${base} ${n}` };
  });
}

// ---------- Expansões, DLCs e remakes ----------

const MAX_EXTRAS = 12;

function extrasOf(raw: unknown, keys: string[]): GameSummary[] {
  return keys
    .flatMap((k) => list(raw, k))
    .filter((g) => !isAdult(g))
    .sort((a, b) => (num(b.first_release_date) ?? 0) - (num(a.first_release_date) ?? 0))
    .map(mapGameSummary)
    .filter((g) => g.slug !== "")
    .slice(0, MAX_EXTRAS);
}

export function mapExtras(raw: unknown): GameExtras {
  return {
    expansions: extrasOf(raw, ["expansions", "standalone_expansions"]),
    dlcs: extrasOf(raw, ["dlcs"]),
    remakes: extrasOf(raw, ["remakes", "remasters"]),
  };
}

// ---------- Série e estúdio ----------

export function mapSeries(raw: unknown): SeriesRef | null {
  const franchise = num(list(raw, "franchises")[0]?.id);
  if (franchise !== null) return { kind: "franchise", id: franchise };
  const collection = num(list(raw, "collections")[0]?.id);
  return collection !== null ? { kind: "collection", id: collection } : null;
}

/** Para a página /franquia/[slug]: a coleção (série principal), senão a franquia. */
export function mapSeriesPage(raw: unknown): { slug: string; name: string } | null {
  for (const key of ["collections", "franchises"]) {
    const s = list(raw, key)[0];
    const slug = typeof s?.slug === "string" ? s.slug : "";
    const name = typeof s?.name === "string" ? s.name : "";
    if (GAME_SLUG.test(slug) && name) return { slug, name };
  }
  return null;
}

export function mapDeveloperId(raw: unknown): number | null {
  const dev = list(raw, "involved_companies").find((c) => c.developer === true);
  return num((dev?.company as Raw | undefined)?.id);
}

// ---------- Frases de lançamento ----------

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** Data por extenso em pt-BR, no fuso UTC ("25 de fevereiro de 2022"). */
export function formatLongDate(timestampSeconds: number): string {
  const date = new Date(timestampSeconds * 1000);
  return `${date.getUTCDate()} de ${MONTHS[date.getUTCMonth()]} de ${date.getUTCFullYear()}`;
}

const DAY_MS = 86_400_000;
const utcDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

/** Fim (exclusivo, em ms UTC) do período de uma data imprecisa: o mês, o trimestre ou o ano. */
function periodEnd(info: ReleaseInfo): number {
  const year = info.year!;
  if (info.precision === "month" && info.month) return Date.UTC(year, info.month, 1);
  if (info.precision === "quarter" && info.quarter) return Date.UTC(year, info.quarter * 3, 1);
  return Date.UTC(year + 1, 0, 1);
}

/** Frase de lançamento em pt-BR e, para datas exatas no futuro, a contagem de dias. */
export function releasePhrase(info: ReleaseInfo, now: Date): { text: string; countdown: string | null } {
  if (info.precision === "tbd" || info.year === null) return { text: "Data a definir", countdown: null };

  if (info.precision === "day" && info.timestamp !== null) {
    const date = new Date(info.timestamp * 1000);
    const label = formatLongDate(info.timestamp);
    const days = Math.round((utcDay(date) - utcDay(now)) / DAY_MS);
    if (days <= 0) return { text: `Lançado em ${label}`, countdown: null };
    return { text: `Lança em ${label}`, countdown: days === 1 ? "falta 1 dia" : `faltam ${days} dias` };
  }

  if (periodEnd(info) <= now.getTime()) return { text: `Lançado em ${info.year}`, countdown: null };
  if (info.precision === "month" && info.month) {
    return { text: `Previsto para ${MONTHS[info.month - 1]} de ${info.year}`, countdown: null };
  }
  if (info.precision === "quarter" && info.quarter) {
    return { text: `Previsto para o ${info.quarter}º trimestre de ${info.year}`, countdown: null };
  }
  return { text: `Previsto para ${info.year}`, countdown: null };
}

/** Número com separador de milhar pt-BR ("2.388"), sem depender do ICU do servidor. */
export function formatCount(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
