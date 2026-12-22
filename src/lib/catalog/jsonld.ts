import { PLATFORM_LABEL } from "./platforms";
import type { GameDetail } from "./types";

/** Dados estruturados (schema.org VideoGame) da página do jogo. Campos sem valor ficam de fora. */
export function gameJsonLd(game: GameDetail, siteUrl: string): Record<string, unknown> {
  const rating = game.ratings.critics ?? game.ratings.players;
  const platforms = game.platforms.filter((p) => p.available).map((p) => PLATFORM_LABEL[p.family]);
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: game.name,
    url: `${siteUrl}/jogo/${game.slug}`,
    description: game.summary ?? undefined,
    image: game.coverUrl ?? undefined,
    datePublished: game.release.timestamp !== null ? new Date(game.release.timestamp * 1000).toISOString().slice(0, 10) : undefined,
    gamePlatform: platforms.length ? platforms : undefined,
    genre: game.genres.length ? game.genres : undefined,
    author: game.developer ? { "@type": "Organization", name: game.developer } : undefined,
    aggregateRating: rating
      ? { "@type": "AggregateRating", ratingValue: rating.score, bestRating: 100, worstRating: 0, ratingCount: rating.count }
      : undefined,
  };
  return Object.fromEntries(Object.entries(ld).filter(([, v]) => v !== undefined));
}

/** JSON para dentro de <script>: "<" vira \u003c para o texto não fechar a tag. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
