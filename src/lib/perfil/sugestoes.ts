import { getStyle } from "@/lib/catalog/styles";
import type { GameSummary } from "@/lib/catalog/types";
import type { Gosto } from "./gosto";

type Weights = Record<string, number>;

const LIKE = 3;
const DISLIKE = -4;

const genreStyle = (slug: string) => {
  const s = getStyle(slug);
  return s && s.source === "genre" ? s : null;
};

/** Pesos por gênero (nome em pt-BR, como em GameSummary.genres) a partir dos estilos do perfil. */
export function tasteWeights(g: Gosto): Weights {
  const w: Weights = {};
  for (const slug of g.gosta) {
    const s = genreStyle(slug);
    if (s) w[s.name] = LIKE;
  }
  for (const slug of g.evita) {
    const s = genreStyle(slug);
    if (s) w[s.name] = DISLIKE;
  }
  return w;
}

export function mergeWeights(a: Weights, b: Weights): Weights {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = (out[k] ?? 0) + v;
  return out;
}

/** O jogo é de algum estilo que a pessoa dispensa (pelos gêneros). */
export function avoids(g: Gosto, game: Pick<GameSummary, "genres">): boolean {
  const names = g.evita.map((slug) => genreStyle(slug)?.name).filter((n): n is string => !!n);
  return names.length > 0 && game.genres.some((genre) => names.includes(genre));
}

/** Ids de gênero do IGDB dos estilos curtidos (os que não são gênero ficam de fora). */
export const likedGenreIds = (slugs: string[]): number[] =>
  slugs.map((slug) => genreStyle(slug)?.igdbId).filter((id): id is number => typeof id === "number");
