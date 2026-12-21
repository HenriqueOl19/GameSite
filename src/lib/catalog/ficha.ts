import type { ClassInd, PortugueseSupport } from "./types";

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
