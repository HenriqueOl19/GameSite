import type { FriendsPlay } from "./ficha";
import type { StoreIds } from "@/lib/precos/types";

export type Tag = { name: string; styleSlug: string | null };

export type PlatformFamily = "pc" | "playstation" | "xbox" | "nintendo" | "mobile";

export type PlatformAvailability = { family: PlatformFamily; available: boolean; versions: string[] };

export type PortugueseSupport =
  | { kind: "unknown" }
  | { kind: "none" }
  | { kind: "pt-BR" | "pt-PT"; interface: boolean; subtitles: boolean; audio: boolean };

export type ClassInd = "L" | "10" | "12" | "14" | "16" | "18";

export type DatePrecision = "day" | "month" | "year" | "quarter" | "tbd";

export type ReleaseInfo = {
  timestamp: number | null;
  year: number | null;
  month: number | null;
  quarter: 1 | 2 | 3 | 4 | null;
  precision: DatePrecision;
};

export type RatingScore = { score: number; count: number };
export type Ratings = { critics: RatingScore | null; players: RatingScore | null };

export type StoreId = "steam" | "epic" | "gog" | "playstation" | "xbox" | "nintendo" | "google-play" | "app-store" | "itch";
export type StoreLink = { store: StoreId; label: string; url: string };
export type OfficialLink = { kind: "site" | "discord"; label: string; url: string };

export type GameVideo = { videoId: string; label: string };

export type SeriesRef = { kind: "franchise" | "collection"; id: number };

/** Tempos em segundos, como o IGDB entrega. */
export type TimeToBeat = { hastily: number | null; normally: number | null; completely: number | null; count: number | null };

export type GameSummary = {
  id: number;
  slug: string;
  name: string;
  coverUrl: string | null;
  year: number | null;
  rating: number | null;
  genres: string[];
  platformFamilies: PlatformFamily[];
  /** Data de lançamento (ms). `null`: o IGDB ainda não tem data. Ausente: item salvo antes deste campo. */
  releaseDate?: number | null;
};

export type GameDetail = GameSummary & {
  summary: string | null;
  heroUrl: string | null;
  developer: string | null;
  platforms: PlatformAvailability[];
  otherPlatforms: string[];
  portuguese: PortugueseSupport;
  classInd: ClassInd | null;
  gameModes: number[];
  friends: FriendsPlay | null;
  timeToBeat: TimeToBeat | null;
  release: ReleaseInfo;
  ratings: Ratings;
  stores: StoreLink[];
  officialLinks: OfficialLink[];
  /** Ids do jogo em cada loja, para buscar preços. */
  storeIds: StoreIds;
  perspectives: string[];
  engines: string[];
  videos: GameVideo[];
  extras: GameExtras;
  series: SeriesRef | null;
  /** Para o link "todos os jogos da série" (/franquia/[slug]). */
  seriesPage: { slug: string; name: string } | null;
  developerId: number | null;
  franchiseGames: GameSummary[];
  studioGames: GameSummary[];
  tags: Tag[];
  screenshots: string[];
  similar: GameSummary[];
};

export type StyleSource = "genre" | "theme" | "keyword";

export type Style = {
  slug: string;
  name: string;
  source: StyleSource;
  igdbId: number;
  description?: string;
};

export type GameExtras = { expansions: GameSummary[]; dlcs: GameSummary[]; remakes: GameSummary[] };
