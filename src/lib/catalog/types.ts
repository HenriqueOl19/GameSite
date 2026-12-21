export type Tag = { name: string; styleSlug: string | null };

export type GameSummary = {
  id: number;
  slug: string;
  name: string;
  coverUrl: string | null;
  year: number | null;
  rating: number | null;
  genres: string[];
};

export type GameDetail = GameSummary & {
  summary: string | null;
  heroUrl: string | null;
  developer: string | null;
  platforms: string[];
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
