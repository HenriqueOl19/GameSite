import type { ClassInd, PortugueseSupport, TimeToBeat } from "./types";

type Raw = Record<string, unknown>;
const list = (raw: unknown, key: string): unknown[] => {
  const v = (raw as Raw | null | undefined)?.[key];
  return Array.isArray(v) ? v : [];
};

// language_support_type do IGDB: 1 = Áudio, 2 = Legendas, 3 = Interface.
const AUDIO = 1;
const SUBTITLES = 2;
const INTERFACE = 3;

/** "Tem em português?" — sem nenhum dado de idioma é "unknown", nunca "none". */
export function mapPortuguese(raw: unknown): PortugueseSupport {
  const supports = list(raw, "language_supports").map((s) => ({
    locale: ((s as Raw)?.language as Raw | undefined)?.locale,
    type: (s as Raw)?.language_support_type,
  }));
  if (supports.length === 0) return { kind: "unknown" };

  for (const locale of ["pt-BR", "pt-PT"] as const) {
    const types = supports.filter((s) => s.locale === locale).map((s) => s.type);
    if (types.length > 0) {
      return {
        kind: locale,
        interface: types.includes(INTERFACE),
        subtitles: types.includes(SUBTITLES),
        audio: types.includes(AUDIO),
      };
    }
  }
  return { kind: "none" };
}

const CLASS_IND_ORGANIZATION = 6;
const CLASS_IND_VALUES: ClassInd[] = ["L", "10", "12", "14", "16", "18"];

/** Classificação indicativa brasileira (ClassInd), ou null se não houver. */
export function mapClassInd(raw: unknown): ClassInd | null {
  for (const r of list(raw, "age_ratings")) {
    const rating = r as Raw;
    if (rating?.organization !== CLASS_IND_ORGANIZATION) continue;
    const value = (rating.rating_category as Raw | undefined)?.rating;
    if (CLASS_IND_VALUES.includes(value as ClassInd)) return value as ClassInd;
  }
  return null;
}

export const GAME_MODE_LABEL: Record<number, string> = {
  1: "Um jogador",
  2: "Multiplayer",
  3: "Cooperativo",
  4: "Tela dividida",
  5: "MMO",
  6: "Battle royale",
};

/** Ids dos modos de jogo conhecidos, aceitando [1] ou [{id: 1}]. */
export function mapGameModes(raw: unknown): number[] {
  return list(raw, "game_modes")
    .map((m) => (typeof m === "number" ? m : (m as Raw)?.id))
    .filter((id): id is number => typeof id === "number" && id in GAME_MODE_LABEL);
}

const positive = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);

/** Até quanto uma categoria pode passar da de cima e ainda ser só ruído da média (aí desce para ela). */
const ORDER_TOLERANCE = 1.5;

/**
 * O IGDB tira a média de cada categoria separado, com poucos jogadores; às vezes a principal passa do 100%.
 * Garante principal ≤ extras ≤ 100%, de cima para baixo: diferença pequena desce para a de cima; grande some (dado errado).
 */
export function orderTimes(t: Pick<TimeToBeat, "hastily" | "normally" | "completely">): Pick<TimeToBeat, "hastily" | "normally" | "completely"> {
  let cap = t.completely;
  const fit = (v: number | null): number | null => {
    if (v === null || cap === null || v <= cap) return v;
    return v <= cap * ORDER_TOLERANCE ? cap : null;
  };
  const normally = fit(t.normally);
  cap = normally ?? cap;
  const hastily = fit(t.hastily);
  return { hastily, normally, completely: t.completely };
}

/** Tempo para zerar (segundos), em ordem (ver orderTimes). Zero ou ausente vira null; sem nenhum dos três tempos, devolve null. */
export function mapTimeToBeat(raw: unknown): TimeToBeat | null {
  const r = (raw ?? {}) as Raw;
  const result: TimeToBeat = {
    ...orderTimes({ hastily: positive(r.hastily), normally: positive(r.normally), completely: positive(r.completely) }),
    count: positive(r.count),
  };
  return result.hastily === null && result.normally === null && result.completely === null ? null : result;
}

/** A partir daqui o tempo é de jogo sem fim (MMO, sandbox): mostramos ∞ e não somamos. */
export const ENDLESS_HOURS = 400;
export const isEndless = (seconds: number) => seconds >= ENDLESS_HOURS * 3600;

/** "44 h", arredondando para a hora mais próxima; abaixo de 1 hora, "menos de 1 h"; 400 h ou mais, "∞". */
export function formatHours(seconds: number): string {
  if (isEndless(seconds)) return "∞";
  if (seconds < 3600) return "menos de 1 h";
  return `${Math.round(seconds / 3600)} h`;
}

/** Como jogar junto, somando os modos de todas as plataformas (o maior número de jogadores). */
export type FriendsPlay = {
  onlineCoop: boolean;
  onlineCoopMax: number | null;
  /** No mesmo lugar: cooperativo local ou tela dividida. */
  couch: boolean;
  couchMax: number | null;
  splitscreen: boolean;
  /** Multijogador online (também competitivo). */
  onlineMax: number | null;
  campaignCoop: boolean;
  dropIn: boolean;
};

const maxOf = (a: number | null, v: unknown) => {
  const n = typeof v === "number" && Number.isInteger(v) && v > 1 ? v : null;
  return n === null ? a : Math.max(a ?? 0, n);
};

export function mapFriends(raw: unknown): FriendsPlay | null {
  const modes = list(raw, "multiplayer_modes").filter((m): m is Raw => typeof m === "object" && m !== null);
  const fp: FriendsPlay = { onlineCoop: false, onlineCoopMax: null, couch: false, couchMax: null, splitscreen: false, onlineMax: null, campaignCoop: false, dropIn: false };
  for (const m of modes) {
    if (m.onlinecoop === true) fp.onlineCoop = true;
    if (m.offlinecoop === true || m.splitscreen === true) fp.couch = true;
    if (m.splitscreen === true) fp.splitscreen = true;
    if (m.campaigncoop === true) fp.campaignCoop = true;
    if (m.dropin === true) fp.dropIn = true;
    fp.onlineCoopMax = maxOf(fp.onlineCoopMax, m.onlinecoopmax);
    fp.couchMax = maxOf(fp.couchMax, m.offlinecoopmax);
    fp.onlineMax = maxOf(fp.onlineMax, m.onlinemax);
  }
  return fp.onlineCoop || fp.couch || fp.onlineMax !== null ? fp : null;
}

const upTo = (n: number | null) => (n ? ` até ${n} jogadores` : "");

/** Frases do cartão "Jogar com amigos". */
export function friendsLines(fp: FriendsPlay): string[] {
  const lines: string[] = [];
  if (fp.onlineCoop) lines.push(`Cooperativo online${upTo(fp.onlineCoopMax)}`);
  if (fp.couch) lines.push(`No mesmo sofá${fp.splitscreen ? " (tela dividida)" : ""}${upTo(fp.couchMax)}`);
  if (!fp.onlineCoop && fp.onlineMax !== null) lines.push(`Multijogador online${upTo(fp.onlineMax)}`);
  if (fp.campaignCoop) lines.push("Campanha em cooperativo");
  if (fp.dropIn) lines.push("Dá para entrar e sair a qualquer hora");
  return lines;
}
