import "server-only";
import { getEmAlta, getEmAltaDoEstilo, getSemprePopulares, type TrendingGame } from "./catalog";
import { getStyle, HOME_STYLE_SLUGS } from "./styles";
import type { GameSummary, Style } from "./types";

export type HomeData = {
  hero: TrendingGame | null;
  trending: GameSummary[];
  styleRows: { style: Style; games: GameSummary[] }[];
  evergreen: GameSummary[];
  error: boolean;
};

const ok = <T>(r: PromiseSettledResult<T>, fallback: T): T => (r.status === "fulfilled" ? r.value : fallback);

export async function getHomeData(): Promise<HomeData> {
  const styles = HOME_STYLE_SLUGS.map(getStyle).filter((s): s is Style => s !== undefined);

  const [trendingRes, evergreenRes, ...styleRes] = await Promise.allSettled([
    getEmAlta(21),
    getSemprePopulares(20),
    ...styles.map((style) => getEmAltaDoEstilo(style, 20)),
  ]);

  const trending = ok(trendingRes as PromiseSettledResult<TrendingGame[]>, []);
  return {
    hero: trending[0] ?? null,
    trending: trending.slice(1),
    styleRows: styles
      .map((style, i) => ({ style, games: ok(styleRes[i] as PromiseSettledResult<GameSummary[]>, []) }))
      .filter((row) => row.games.length > 0),
    evergreen: ok(evergreenRes as PromiseSettledResult<GameSummary[]>, []),
    error: trendingRes.status === "rejected",
  };
}
