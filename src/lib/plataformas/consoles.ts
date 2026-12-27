import { parsePlatform, PLATFORM_FAMILIES, platformWhere } from "@/lib/catalog/platforms";
import type { PlatformFamily } from "@/lib/catalog/types";

/**
 * "Meus consoles" valendo no site todo: a escolha fica no navegador (e na conta) e é copiada para um cookie,
 * para o servidor já montar as listas só com jogos dos consoles da pessoa.
 */
export const CONSOLES_COOKIE = "gamesite-consoles";

const inSiteOrder = (list: readonly string[]): PlatformFamily[] => PLATFORM_FAMILIES.filter((f) => list.includes(f));

export const consolesCookieValue = (families: PlatformFamily[]): string => inSiteOrder(families).join(".");

export const parseConsolesCookie = (value: string | undefined): PlatformFamily[] => inSiteOrder((value ?? "").split("."));

/** Condição do IGDB: o jogo existe em pelo menos um dos consoles. Sem consoles, nenhuma condição. */
export function platformsWhere(families: PlatformFamily[]): string {
  if (families.length === 0) return "";
  if (families.length === 1) return platformWhere(families[0]);
  return `(${families.map(platformWhere).join(" | ")})`;
}

/** O filtro escolhido numa página: os consoles da pessoa, todos, ou uma plataforma. */
export type PlatformChoice = "meus" | "todas" | PlatformFamily;
export const ALL_PLATFORMS_PARAM = "todas";

/** Qual filtro vale: o do endereço (?plataforma=); sem ele, os consoles da pessoa; sem consoles, todos. */
export function resolvePlatforms(param: string | string[] | undefined, mine: PlatformFamily[]): { families: PlatformFamily[]; active: PlatformChoice } {
  const v = Array.isArray(param) ? param[0] : param;
  if (v === ALL_PLATFORMS_PARAM) return { families: [], active: "todas" };
  const one = parsePlatform(v);
  if (one) return { families: [one], active: one };
  return mine.length > 0 ? { families: mine, active: "meus" } : { families: [], active: "todas" };
}

