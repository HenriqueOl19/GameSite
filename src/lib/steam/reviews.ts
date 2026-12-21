import "server-only";
import { unstable_cache } from "next/cache";

export type SteamReview = {
  id: string;
  text: string;
  recommended: boolean;
  /** Horas jogadas quando escreveu a avaliação. */
  hours: number | null;
  createdAt: number;
  helpful: number;
  url: string | null;
};

export type SteamReviews = {
  summary: { label: string | null; percentPositive: number | null; total: number };
  reviews: SteamReview[];
};

const ENDPOINT = "https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/";
const MAX_REVIEWS = 6;
const MAX_TEXT = 600;
const CACHE_TTL = 86_400;
const TIMEOUT_MS = 5000;

// Os mesmos termos que a própria Steam usa em português.
const SCORE_LABEL: Record<string, string> = {
  "Overwhelmingly Positive": "Extremamente positivas",
  "Very Positive": "Muito positivas",
  Positive: "Positivas",
  "Mostly Positive": "Ligeiramente positivas",
  Mixed: "Neutras",
  "Mostly Negative": "Ligeiramente negativas",
  Negative: "Negativas",
  "Very Negative": "Muito negativas",
  "Overwhelmingly Negative": "Extremamente negativas",
};

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" && v.length > 0 ? v : null);

/** O appid da Steam a partir da URL da loja (store.steampowered.com/app/<id>). */
export function steamAppId(url: string): number | null {
  try {
    const u = new URL(url);
    if (u.hostname !== "store.steampowered.com") return null;
    const m = u.pathname.match(/^\/app\/(\d+)/);
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}

/** Texto puro: sem BBCode da Steam nem HTML, espaços arrumados, cortado na palavra. */
function cleanText(raw: string): string {
  const text = raw
    .replace(/\[\/?[a-z0-9*]+(=[^\]]*)?\]/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (text.length <= MAX_TEXT) return text;
  const cut = text.slice(0, MAX_TEXT - 1);
  const space = Math.max(cut.lastIndexOf(" "), cut.lastIndexOf("\n"));
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[\s,.;:]+$/, "")}…`;
}

export function mapSteamReviews(raw: unknown, appId: number): SteamReviews | null {
  const response = obj(obj(raw)?.response);
  if (!response) return null;
  const summary = obj(response.query_summary) ?? {};
  const list = Array.isArray(response.reviews) ? response.reviews : [];
  const reviews = list.flatMap((item): SteamReview[] => {
    const r = obj(item);
    const id = str(r?.recommendationid);
    const rawText = str(r?.review);
    if (!r || !id || !rawText) return [];
    const text = cleanText(rawText);
    if (!text) return [];
    const author = obj(r.author);
    const minutes = num(author?.playtime_at_review);
    const steamId = str(author?.steamid);
    return [
      {
        id,
        text,
        recommended: r.voted_up === true,
        hours: minutes === null ? null : Math.round(minutes / 60),
        createdAt: num(r.timestamp_created) ?? 0,
        helpful: num(r.votes_up) ?? 0,
        url: steamId ? `https://steamcommunity.com/profiles/${steamId}/recommended/${appId}/` : null,
      },
    ];
  });
  if (reviews.length === 0) return null;

  const positive = num(summary.total_positive);
  const negative = num(summary.total_negative);
  const votes = (positive ?? 0) + (negative ?? 0);
  const desc = str(summary.review_score_desc);
  return {
    summary: {
      label: desc ? (SCORE_LABEL[desc] ?? null) : null,
      percentPositive: positive !== null && votes > 0 ? Math.round((positive / votes) * 100) : null,
      total: num(summary.total_reviews) ?? votes,
    },
    reviews: reviews.slice(0, MAX_REVIEWS),
  };
}

/** Chama a Steam. Qualquer falha lança erro, para que o unstable_cache não a guarde. */
async function fetchSteamReviews(appId: number): Promise<SteamReviews | null> {
  const input = { appid: appId, languages: ["brazilian"], filter: 0, day_range: 0, num_per_page: MAX_REVIEWS };
  const res = await fetch(`${ENDPOINT}?input_json=${encodeURIComponent(JSON.stringify(input))}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Steam respondeu ${res.status}`);
  return mapSteamReviews(await res.json(), appId);
}

const cachedSteamReviews = unstable_cache(fetchSteamReviews, ["steam", "reviews", "pt-br"], { revalidate: CACHE_TTL });

/** Avaliações em português mais úteis do jogo na Steam, ou null (sem avaliações, Steam fora do ar ou lenta). */
export async function getSteamReviews(appId: number): Promise<SteamReviews | null> {
  try {
    return await cachedSteamReviews(appId);
  } catch (error) {
    console.warn("[steam] avaliações indisponíveis:", error instanceof Error ? error.message : error);
    return null;
  }
}
