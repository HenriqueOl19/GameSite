import type { ListItem } from "@/lib/browser/lista";
import { PER_LEVEL } from "@/lib/browser/nivel";
import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { STYLES } from "@/lib/catalog/styles";
import type { PlatformFamily } from "@/lib/catalog/types";
import { MAX_GOAL, type Goals } from "@/lib/metas/validar";

/**
 * Cartão de jogador: imagem para compartilhar feita a partir de um link.
 * O link só leva o que o servidor consegue conferir: slugs (o nome vem do IGDB), números e estilos do site.
 * Assim ninguém monta um cartão com texto qualquer no endereço do SavePoint.
 */
export type CardData = {
  playing: string[];
  finished: number;
  queue: number;
  styles: string[];
  level: number;
  /** Onde a pessoa joga (as famílias de plataforma do site). */
  platforms: PlatformFamily[];
  /** Meta do ano: zerados deste ano de quantos. */
  goal: { done: number; target: number } | null;
  /** Último jogo zerado (slug). */
  last: string | null;
  /** Primeiro da fileira S da tier list (slug). */
  favorite: string | null;
};

/** O que o cartão leva além da lista: vem de outras partes do navegador. */
export type CardExtras = { now: number; platforms: PlatformFamily[]; goals: Goals; favorite: string | null };

const FAMILIES = new Set(Object.keys(PLATFORM_LABEL));
/** Ano em São Paulo (UTC−3), o mesmo das metas. */
const yearOf = (ms: number) => new Date(ms - 3 * 3600_000).getUTCFullYear();

const MAX_PLAYING = 3;
const MAX_STYLES = 3;
const MAX_COUNT = 9999;
const SLUG = /^[a-z0-9-]{1,80}$/;
const STYLE_NAMES = new Set(STYLES.map((s) => s.name));

function topStyles(items: ListItem[]): string[] {
  const counts = new Map<string, number>();
  items.forEach((item, order) =>
    item.genres.forEach((g, pos) => {
      if (STYLE_NAMES.has(g)) counts.set(g, (counts.get(g) ?? 0) + 1 - (order * 10 + pos) / 1e6);
    }),
  );
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_STYLES)
    .map(([name]) => name);
}

/** Parâmetros do link do cartão a partir da lista do navegador. */
export function cardQuery(items: ListItem[], extras?: CardExtras): string {
  const playing = items
    .filter((i) => i.status === "jogando")
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, MAX_PLAYING)
    .map((i) => i.slug);
  const played = items.filter((i) => i.status === "jogando" || i.status === "zerei");
  const styles = topStyles(played.length > 0 ? played : items);
  const finished = items.filter((i) => i.status === "zerei");
  const params = new URLSearchParams({
    j: playing.join(","),
    z: String(finished.length),
    f: String(items.filter((i) => i.status === "quero").length),
    e: styles.join(","),
  });
  const last = [...finished].sort((a, b) => (b.finishedAt ?? b.addedAt) - (a.finishedAt ?? a.addedAt))[0];
  if (last) params.set("u", last.slug);
  if (!extras) return params.toString();
  if (extras.favorite) params.set("s", extras.favorite);
  if (extras.platforms.length > 0) params.set("p", extras.platforms.join(","));
  const year = yearOf(extras.now);
  const target = extras.goals[year];
  if (target) params.set("m", `${finished.filter((i) => yearOf(i.finishedAt ?? i.addedAt) === year).length}-${target}`);
  return params.toString();
}

const count = (v: string | null) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? Math.min(n, MAX_COUNT) : 0;
};
const list = (v: string | null) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

const slug = (v: string | null) => (v && SLUG.test(v) ? v : null);

/** "feitos-meta": a meta precisa ser válida; os feitos param na meta. */
function parseGoal(v: string | null): CardData["goal"] {
  const m = /^(\d{1,4})-(\d{1,3})$/.exec(v ?? "");
  if (!m) return null;
  const target = Number(m[2]);
  if (target < 1 || target > MAX_GOAL) return null;
  return { done: Math.min(Number(m[1]), target), target };
}

/** Lê o link do cartão aceitando só dados conferíveis. */
export function parseCard(sp: URLSearchParams): CardData {
  const finished = count(sp.get("z"));
  return {
    playing: list(sp.get("j")).filter((s) => SLUG.test(s)).slice(0, MAX_PLAYING),
    finished,
    queue: count(sp.get("f")),
    styles: list(sp.get("e")).filter((s) => STYLE_NAMES.has(s)).slice(0, MAX_STYLES),
    level: Math.floor(finished / PER_LEVEL) + 1,
    platforms: [...new Set(list(sp.get("p")))].filter((p): p is PlatformFamily => FAMILIES.has(p)),
    goal: parseGoal(sp.get("m")),
    last: slug(sp.get("u")),
    favorite: slug(sp.get("s")),
  };
}
