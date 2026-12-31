import type { Recap } from "@/lib/browser/retrospectiva";
import { STYLES } from "@/lib/catalog/styles";
import { coverId } from "@/lib/tierlist/tiers";

/**
 * Retrospectiva em imagem de story: o link só leva números, ids de capa do IGDB e um estilo do site.
 * Assim ninguém monta uma imagem com texto qualquer no endereço do SavePoint.
 */
export type RecapImage = {
  year: number;
  finished: number;
  hours: number;
  /** Alguma hora veio da Steam (horas jogadas) ou é tudo tempo médio (horas estimadas)? */
  realHours: boolean;
  style: string | null;
  /** Mês mais forte, de 1 a 12. */
  month: number | null;
  /** Zerados por mês (0 = janeiro). */
  months: number[];
  covers: string[];
};

export const MAX_COVERS = 12;
const MAX_COUNT = 9999;
const MAX_HOURS = 99999;
const COVER_ID = /^[a-z0-9]{1,40}$/;
const STYLE_NAMES = new Set(STYLES.map((s) => s.name));

export function recapImageQuery(r: Recap): string {
  const p = new URLSearchParams();
  p.set("ano", String(r.year));
  p.set("z", String(r.games.length));
  p.set("h", String(r.hours));
  if (r.steamCount > 0) p.set("hr", "1");
  if (r.topGenres[0]) p.set("e", r.topGenres[0].name);
  if (r.busiestMonth) p.set("m", String(r.busiestMonth.month));
  p.set("mm", r.months.join("."));
  const covers = r.games.flatMap((g) => coverId(g.coverUrl) ?? []).slice(0, MAX_COVERS);
  if (covers.length > 0) p.set("c", covers.join("."));
  return p.toString();
}

/** Inteiro entre min e max; fora disso, null. */
function int(v: string | null, min: number, max: number): number | null {
  if (v === null || !/^\d{1,6}$/.test(v)) return null;
  const n = Number(v);
  return n >= min && n <= max ? n : null;
}

/** Ano em São Paulo (UTC−3), o mesmo da retrospectiva e das metas. */
const yearOf = (now: Date) => new Date(now.getTime() - 3 * 3600_000).getUTCFullYear();

export function parseRecapImage(sp: URLSearchParams, now: Date = new Date()): RecapImage {
  const style = sp.get("e");
  const rawMonths = (sp.get("mm") ?? "").split(".");
  return {
    year: int(sp.get("ano"), 2000, yearOf(now)) ?? yearOf(now),
    finished: int(sp.get("z"), 0, MAX_COUNT) ?? 0,
    hours: int(sp.get("h"), 0, MAX_HOURS) ?? 0,
    realHours: sp.get("hr") === "1",
    style: style && STYLE_NAMES.has(style) ? style : null,
    month: int(sp.get("m"), 1, 12),
    months: Array.from({ length: 12 }, (_, i) => int(rawMonths[i] ?? null, 0, MAX_COUNT) ?? 0),
    covers: (sp.get("c") ?? "").split(".").filter((id) => COVER_ID.test(id)).slice(0, MAX_COVERS),
  };
}
