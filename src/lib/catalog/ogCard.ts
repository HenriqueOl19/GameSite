import { resizeIgdbUrl } from "./images";
import type { GameDetail } from "./types";

export type OgCard = { title: string; cover: string | null; year: number | null; score: number | null };

const MAX_TITLE = 60;

/** Dados do cartão de prévia (WhatsApp/Discord) de um jogo; null usa a prévia geral. */
export function ogCardData(game: Pick<GameDetail, "name" | "coverUrl" | "year" | "ratings"> | null): OgCard | null {
  if (!game) return null;
  const title = game.name.length > MAX_TITLE ? `${game.name.slice(0, MAX_TITLE - 1)}…` : game.name;
  const critics = game.ratings.critics;
  return {
    title,
    cover: game.coverUrl ? resizeIgdbUrl(game.coverUrl, "cover_big") : null,
    year: game.year,
    score: critics ? Math.round(critics.score) : null,
  };
}
