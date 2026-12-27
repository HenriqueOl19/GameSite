import { STYLES, getStyle } from "@/lib/catalog/styles";

/** Jogo marcado como "já amei" na configuração do jogador. */
export type LovedGame = { id: number; slug: string; name: string; coverUrl: string | null };

/** O gosto da pessoa: estilos que curte, que dispensa e jogos que amou. */
export type Gosto = {
  gosta: string[];
  evita: string[];
  amados: LovedGame[];
  /** Quando terminou a configuração (ms). */
  feitoEm: number | null;
  /** Quando pulou a configuração (ms). */
  puladoEm: number | null;
  /** Jogos marcados como "não curti" (slugs, os mais recentes no fim). */
  naoCurti: string[];
  /** Quantos jogos de cada estilo (slug de gênero) a pessoa já marcou como "não curti". */
  rejeicoes: Record<string, number>;
  /** Estilos que a pessoa preferiu continuar vendo quando o site perguntou. */
  mantidos: string[];
};

export const EMPTY_GOSTO: Gosto = { gosta: [], evita: [], amados: [], feitoEm: null, puladoEm: null, naoCurti: [], rejeicoes: {}, mantidos: [] };
export const MAX_NAO_CURTI = 300;
/** Com quantos "não curti" do mesmo estilo o site pergunta se é para dispensar o estilo. */
export const REJECTS_TO_ASK = 3;
export const MAX_AMADOS = 12;
/** Quem pula volta a ver a configuração depois destes dias. */
export const SKIP_DAYS = 7;

/** Estilos mostrados primeiro na configuração; os outros ficam em "Mostrar todos". */
export const ONBOARDING_STYLES: string[] = [
  "acao",
  "aventura",
  "rpg",
  "tiro",
  "plataforma",
  "corrida",
  "luta",
  "esporte",
  "estrategia",
  "simulador",
  "quebra-cabeca",
  "terror",
  "mundo-aberto",
  "soulslike",
  "roguelike",
  "metroidvania",
  "furtividade",
  "sobrevivencia",
  "cozy",
  "indie",
  "cooperativo",
  "festa",
];

const SLUG = /^[a-z0-9-]{1,80}$/;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const time = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);

function styleList(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((s): s is string => typeof s === "string" && getStyle(s) !== undefined))];
}

function lovedList(v: unknown): LovedGame[] {
  if (!Array.isArray(v)) return [];
  const out: LovedGame[] = [];
  for (const g of v) {
    if (!isRecord(g) || !Number.isInteger(g.id) || typeof g.slug !== "string" || !SLUG.test(g.slug) || typeof g.name !== "string") continue;
    if (out.some((o) => o.id === g.id)) continue;
    out.push({ id: g.id as number, slug: g.slug, name: g.name.slice(0, 200), coverUrl: typeof g.coverUrl === "string" ? g.coverUrl : null });
  }
  return out.slice(0, MAX_AMADOS);
}

export function parseGosto(raw: unknown): Gosto | null {
  if (!isRecord(raw) || raw.v !== 1) return null;
  const gosta = styleList(raw.gosta);
  return {
    gosta,
    evita: styleList(raw.evita).filter((s) => !gosta.includes(s)),
    amados: lovedList(raw.amados),
    feitoEm: time(raw.feitoEm),
    puladoEm: time(raw.puladoEm),
    naoCurti: Array.isArray(raw.naoCurti)
      ? [...new Set(raw.naoCurti.filter((s): s is string => typeof s === "string" && SLUG.test(s)))].slice(-MAX_NAO_CURTI)
      : [],
    rejeicoes: isRecord(raw.rejeicoes)
      ? Object.fromEntries(
          Object.entries(raw.rejeicoes).filter(([k, n]) => getStyle(k) !== undefined && Number.isInteger(n) && (n as number) > 0 && (n as number) < 10_000),
        ) as Record<string, number>
      : {},
    mantidos: styleList(raw.mantidos),
  };
}

const GENRE_SLUG = new Map(STYLES.filter((s) => s.source === "genre").map((s) => [s.name, s.slug]));

/**
 * "Não curti" num jogo: ele entra em naoCurti e conta para os estilos dele. Devolve o estilo a perguntar
 * ("quer dispensar?") quando chega a REJECTS_TO_ASK e a pessoa ainda não decidiu sobre ele.
 */
export function rejectGame(g: Gosto, game: { slug: string; genres: string[] }): { gosto: Gosto; ask: string | null } {
  const naoCurti = [...g.naoCurti.filter((s) => s !== game.slug), game.slug].slice(-MAX_NAO_CURTI);
  const rejeicoes = { ...g.rejeicoes };
  const styles = [...new Set(game.genres.map((n) => GENRE_SLUG.get(n)).filter((s): s is string => !!s))];
  for (const slug of styles) rejeicoes[slug] = (rejeicoes[slug] ?? 0) + 1;
  const decided = new Set([...g.gosta, ...g.evita, ...g.mantidos]);
  const ask = styles.find((s) => rejeicoes[s] >= REJECTS_TO_ASK && !decided.has(s)) ?? null;
  return { gosto: { ...g, naoCurti, rejeicoes }, ask };
}

/** A pessoa quer continuar vendo o estilo: o site não pergunta mais. */
export const keepStyle = (g: Gosto, slug: string): Gosto => (g.mantidos.includes(slug) ? g : { ...g, mantidos: [...g.mantidos, slug] });

export const serializeGosto = (g: Gosto) => ({ v: 1, ...g });

/** Marca ou desmarca um estilo numa lista; ele sai da outra. */
export function toggleStyle(g: Gosto, slug: string, list: "gosta" | "evita"): Gosto {
  if (!getStyle(slug)) return g;
  const other = list === "gosta" ? "evita" : "gosta";
  const on = g[list].includes(slug);
  return { ...g, [list]: on ? g[list].filter((s) => s !== slug) : [...g[list], slug], [other]: g[other].filter((s) => s !== slug) };
}

/** Marca ou desmarca um jogo amado, até MAX_AMADOS. */
export function toggleLoved(g: Gosto, game: LovedGame): Gosto {
  if (g.amados.some((a) => a.id === game.id)) return { ...g, amados: g.amados.filter((a) => a.id !== game.id) };
  if (g.amados.length >= MAX_AMADOS) return g;
  return { ...g, amados: [...g.amados, { id: game.id, slug: game.slug, name: game.name, coverUrl: game.coverUrl }] };
}

/** A configuração ainda não foi feita (ou foi pulada há mais de SKIP_DAYS). */
export function shouldOnboard(g: Gosto, now: number): boolean {
  if (g.feitoEm !== null) return false;
  return g.puladoEm === null || now - g.puladoEm > SKIP_DAYS * 86_400_000;
}

export const isBot = (ua: string) => /bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(ua);

/** Só endereços do próprio site, para não virar redirecionamento aberto. */
export function safeReturnPath(v: string | undefined): string {
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.includes("\\")) return "/";
  return v;
}
