import "server-only";
import { getCooperativos, getCurtosBemAvaliados, getEmAlta, getEmAltaDoEstilo, getSemprePopulares, type TrendingGame } from "./catalog";
import { getStyle, HOME_STYLE_SLUGS } from "./styles";
import type { GameSummary, Style } from "./types";

export type HomeData = {
  /** Posições 1–5 do ranking em alta (carrossel). */
  heroes: TrendingGame[];
  /** Posições 1–10 do ranking em alta (Top 10). */
  top10: GameSummary[];
  styleRows: { style: Style; games: GameSummary[] }[];
  evergreen: GameSummary[];
  /** Cooperativos populares ("Para jogar com amigos"). */
  friends: GameSummary[];
  /** Curtinhos e bem avaliados (até 10 h). */
  short: GameSummary[];
  error: boolean;
};

const ok = <T>(r: PromiseSettledResult<T>, fallback: T): T => (r.status === "fulfilled" ? r.value : fallback);

export async function getHomeData(): Promise<HomeData> {
  const styles = HOME_STYLE_SLUGS.map(getStyle).filter((s): s is Style => s !== undefined);

  const [trendingRes, evergreenRes, friendsRes, shortRes, ...styleRes] = await Promise.allSettled([
    getEmAlta(10),
    getSemprePopulares(20),
    getCooperativos(20),
    getCurtosBemAvaliados(20),
    ...styles.map((style) => getEmAltaDoEstilo(style, 20)),
  ]);

  const trending = ok(trendingRes as PromiseSettledResult<TrendingGame[]>, []);
  return {
    heroes: trending.slice(0, 5),
    top10: trending.slice(0, 10),
    styleRows: styles
      .map((style, i) => ({ style, games: ok(styleRes[i] as PromiseSettledResult<GameSummary[]>, []) }))
      .filter((row) => row.games.length > 0),
    evergreen: ok(evergreenRes as PromiseSettledResult<GameSummary[]>, []),
    friends: ok(friendsRes as PromiseSettledResult<GameSummary[]>, []),
    short: ok(shortRes as PromiseSettledResult<GameSummary[]>, []),
    error: trendingRes.status === "rejected",
  };
}
