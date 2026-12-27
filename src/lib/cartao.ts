import type { ListItem } from "@/lib/browser/lista";
import { PER_LEVEL } from "@/lib/browser/nivel";
import { STYLES } from "@/lib/catalog/styles";

/**
 * Cartão de jogador: imagem para compartilhar feita a partir de um link.
 * O link só leva o que o servidor consegue conferir: slugs (o nome vem do IGDB), números e estilos do site.
 * Assim ninguém monta um cartão com texto qualquer no endereço do SavePoint.
 */
export type CardData = { playing: string[]; finished: number; queue: number; styles: string[]; level: number };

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
export function cardQuery(items: ListItem[]): string {
  const playing = items
    .filter((i) => i.status === "jogando")
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, MAX_PLAYING)
    .map((i) => i.slug);
  const played = items.filter((i) => i.status === "jogando" || i.status === "zerei");
  const styles = topStyles(played.length > 0 ? played : items);
  return new URLSearchParams({
    j: playing.join(","),
    z: String(items.filter((i) => i.status === "zerei").length),
    f: String(items.filter((i) => i.status === "quero").length),
    e: styles.join(","),
  }).toString();
}

const count = (v: string | null) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? Math.min(n, MAX_COUNT) : 0;
};
const list = (v: string | null) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

/** Lê o link do cartão aceitando só dados conferíveis. */
export function parseCard(sp: URLSearchParams): CardData {
  const finished = count(sp.get("z"));
  return {
    playing: list(sp.get("j")).filter((s) => SLUG.test(s)).slice(0, MAX_PLAYING),
    finished,
    queue: count(sp.get("f")),
    styles: list(sp.get("e")).filter((s) => STYLE_NAMES.has(s)).slice(0, MAX_STYLES),
    level: Math.floor(finished / PER_LEVEL) + 1,
  };
}
