export type Tag = { name: string; styleSlug: string | null };

export type PlatformFamily = "pc" | "playstation" | "xbox" | "nintendo" | "mobile";

export type PlatformAvailability = { family: PlatformFamily; available: boolean; versions: string[] };

export type PortugueseSupport =
  | { kind: "unknown" }
  | { kind: "none" }
  | { kind: "pt-BR" | "pt-PT"; interface: boolean; subtitles: boolean; audio: boolean };

export type ClassInd = "L" | "10" | "12" | "14" | "16" | "18";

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
  timeToBeat: TimeToBeat | null;
  tags: Tag[];
  screenshots: string[];
  videoId: string | null;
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
