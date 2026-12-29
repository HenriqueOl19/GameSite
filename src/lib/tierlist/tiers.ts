import { GAME_SLUG } from "@/lib/catalog/slug";

/** Tier list dos zerados: cada fileira guarda slugs, na ordem em que a pessoa colocou. */
export const TIERS = ["S", "A", "B", "C", "D"] as const;
export type Tier = (typeof TIERS)[number];
export type Tiers = Record<Tier, string[]>;

export const EMPTY_TIERS: Tiers = { S: [], A: [], B: [], C: [], D: [] };

/** Quantas capas cabem numa fileira da imagem para compartilhar. */
export const MAX_PER_TIER_IMAGE = 14;
const MAX_PER_TIER = 500;

type Game = { slug: string; name: string; coverUrl: string | null };

/**
 * Põe o jogo na fileira (null = tira da tier list), saindo de onde estava: antes do jogo `before`
 * se ele estiver nessa fileira, senão no fim.
 */
export function place(tiers: Tiers, slug: string, tier: Tier | null, before: string | null = null): Tiers {
  const next = Object.fromEntries(TIERS.map((t) => [t, tiers[t].filter((s) => s !== slug)])) as Tiers;
  if (tier) {
    const row = next[tier];
    const at = before ? row.indexOf(before) : -1;
    next[tier] = at === -1 ? [...row, slug] : [...row.slice(0, at), slug, ...row.slice(at)];
  }
  return next;
}

/** Fileiras com os jogos zerados de hoje; os zerados sem fileira ficam esperando nota. */
export function arrange<G extends Game>(tiers: Tiers, finished: G[]): { rows: Record<Tier, G[]>; pool: G[] } {
  const bySlug = new Map(finished.map((g) => [g.slug, g]));
  const placed = new Set<string>();
  const rows = Object.fromEntries(
    TIERS.map((t) => [
      t,
      tiers[t].flatMap((slug) => {
        const g = bySlug.get(slug);
        if (!g || placed.has(slug)) return [];
        placed.add(slug);
        return [g];
      }),
    ]),
  ) as Record<Tier, G[]>;
  return { rows, pool: finished.filter((g) => !placed.has(g.slug)) };
}

/** Lê a tier list guardada no navegador; null se não for o formato esperado. */
export function parseTiers(raw: unknown): Tiers | null {
  if (typeof raw !== "object" || raw === null || (raw as { v?: unknown }).v !== 1) return null;
  const stored = (raw as { tiers?: unknown }).tiers;
  if (typeof stored !== "object" || stored === null) return null;
  const seen = new Set<string>();
  const tiers = { ...EMPTY_TIERS };
  for (const t of TIERS) {
    const list = (stored as Record<string, unknown>)[t];
    if (!Array.isArray(list)) continue;
    tiers[t] = list
      .filter((s): s is string => typeof s === "string" && s.length <= 120 && GAME_SLUG.test(s) && !seen.has(s) && Boolean(seen.add(s)))
      .slice(0, MAX_PER_TIER);
  }
  return tiers;
}

const IGDB_COVER = /^https:\/\/images\.igdb\.com\/igdb\/image\/upload\/t_[a-z0-9_]+\/([a-z0-9]+)\.(?:jpg|webp|png)$/;
const COVER_ID = /^[a-z0-9]{1,24}$/;

/** Id da capa no IGDB (ex.: co4jni); só capas do IGDB entram na imagem. */
export function coverId(url: string | null): string | null {
  return url ? (IGDB_COVER.exec(url)?.[1] ?? null) : null;
}

/** Parâmetros do link da imagem: só ids de capa do IGDB, separados por ponto, por fileira. */
export function imageQuery(rows: Record<Tier, Game[]>): string {
  const params = new URLSearchParams();
  for (const t of TIERS) {
    const ids = rows[t].flatMap((g) => coverId(g.coverUrl) ?? []).slice(0, MAX_PER_TIER_IMAGE);
    if (ids.length > 0) params.set(t, ids.join("."));
  }
  return params.toString();
}

/** Lê o link da imagem aceitando só ids de capa (nada de texto qualquer no endereço do site). */
export function parseImageQuery(sp: URLSearchParams): Record<Tier, string[]> {
  return Object.fromEntries(
    TIERS.map((t) => [t, (sp.get(t) ?? "").split(".").filter((id) => COVER_ID.test(id)).slice(0, MAX_PER_TIER_IMAGE)]),
  ) as Record<Tier, string[]>;
}
