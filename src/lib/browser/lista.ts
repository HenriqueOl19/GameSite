"use client";

import type { GameSummary } from "@/lib/catalog/types";
import { allowedStatuses } from "@/lib/catalog/lancamento";
import { parseGameSummary, pickSummary } from "./gameSummary";
import { createLocalStore, isRecord } from "./localStore";
import { cloud } from "./nuvem";

/**
 * "Quero jogar" é uma lista só, com dois estados guardados como antes (sem migração):
 * `quero` = já comprado, "na estante" (entra na fila de jogar); `desejo` = falta comprar,
 * "na vitrine" (mostra o preço de hoje e recebe aviso de promoção e preço-alvo).
 */
export type ListStatus = "quero" | "jogando" | "pausado" | "desejo" | "zerei";
/**
 * `target`: preço-alvo em centavos (lista de desejos). `finishedAt`: quando foi marcado "Zerei" (ms).
 * `position`: ordem no "Quero jogar" (crescente; sem ela, vale `addedAt`). `steamMinutes`: horas jogadas na Steam (min).
 */
export type ListItem = GameSummary & { status: ListStatus; addedAt: number; target?: number; finishedAt?: number; position?: number; steamMinutes?: number };
export type ListMap = Record<string, ListItem>;

export const LIST_STATUS_LABEL: Record<ListStatus, string> = {
  quero: "Quero jogar",
  jogando: "Jogando",
  pausado: "Pausado",
  desejo: "Quero jogar",
  zerei: "Zerei",
};

/** As situações que a pessoa escolhe no menu ("Quero jogar" cobre estante e vitrine). */
export const MENU_STATUSES: ListStatus[] = ["quero", "jogando", "pausado", "zerei"];

/** Está no "Quero jogar" (comprado ou não)? */
export const isWant = (status: ListStatus) => status === "quero" || status === "desejo";

const STATUSES = Object.keys(LIST_STATUS_LABEL) as ListStatus[];

/** Minutos jogados na Steam: inteiro ≥ 0. */
export const minutesOf = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1e9 ? (v as number) : undefined);

const timeOf = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined);

function parseItem(slug: string, v: unknown): ListItem | null {
  const g = parseGameSummary(v);
  if (!g || g.slug !== slug || !isRecord(v) || !STATUSES.includes(v.status as ListStatus)) return null;
  const target = Number.isInteger(v.target) && (v.target as number) > 0 && (v.target as number) <= 9_999_999 ? (v.target as number) : undefined;
  const finishedAt = timeOf(v.finishedAt);
  const position = typeof v.position === "number" && Number.isFinite(v.position) ? v.position : undefined;
  const steamMinutes = minutesOf(v.steamMinutes);
  return {
    ...g,
    status: v.status as ListStatus,
    addedAt: typeof v.addedAt === "number" && Number.isFinite(v.addedAt) ? v.addedAt : 0,
    ...(target ? { target } : {}),
    ...(finishedAt !== undefined ? { finishedAt } : {}),
    ...(position !== undefined ? { position } : {}),
    ...(steamMinutes !== undefined ? { steamMinutes } : {}),
  };
}

function parseList(raw: unknown): ListMap | null {
  if (!isRecord(raw) || raw.v !== 1 || !isRecord(raw.jogos)) return null;
  const out: ListMap = {};
  for (const [slug, v] of Object.entries(raw.jogos)) {
    const item = parseItem(slug, v);
    if (item) out[slug] = item;
  }
  return out;
}

export const listStore = createLocalStore<ListMap>("gamesite:lista", parseList, {}, (jogos) => ({ v: 1, jogos }));

export function saveToList(game: GameSummary, status: ListStatus): void {
  // Antes do lançamento só dá para querer o jogo: Jogando, Pausado e Zerei não fazem sentido.
  const now = Date.now();
  if (!allowedStatuses(game, now).includes(status)) return;
  const list = listStore.get() ?? {};
  const prev = list[game.slug];
  // Zerei: guarda quando (para a retrospectiva). Quero jogar: entra no fim da fila.
  const finishedAt = status === "zerei" ? (prev?.status === "zerei" && prev.finishedAt ? prev.finishedAt : now) : undefined;
  const position = status === "quero" ? (prev?.status === "quero" && prev.position !== undefined ? prev.position : now) : undefined;
  const item: ListItem = {
    ...pickSummary(game),
    status,
    addedAt: prev?.addedAt ?? now,
    ...(prev?.target ? { target: prev.target } : {}),
    ...(finishedAt !== undefined ? { finishedAt } : {}),
    ...(position !== undefined ? { position } : {}),
    ...(prev?.steamMinutes !== undefined ? { steamMinutes: prev.steamMinutes } : {}),
  };
  listStore.set({ ...list, [game.slug]: item });
  cloud.saveItem(item);
}

/**
 * Salvar em "Quero jogar": jogo novo vai para a vitrine (falta comprar); quem já está no Quero jogar
 * fica onde está; quem veio de Jogando, Pausado ou Zerei vai para a estante (o jogo já é seu).
 */
export function saveWant(game: GameSummary): void {
  const prev = (listStore.get() ?? {})[game.slug];
  const status: ListStatus = !prev ? "desejo" : isWant(prev.status) ? prev.status : "quero";
  saveToList(game, status);
}

/** "Comprei": da vitrine para a estante (fim da fila); desfazer volta para a vitrine. Só no Quero jogar. */
export function setPurchased(slug: string, bought: boolean): void {
  const item = (listStore.get() ?? {})[slug];
  if (!item || !isWant(item.status)) return;
  const status: ListStatus = bought ? "quero" : "desejo";
  if (item.status !== status) saveToList(item, status);
}

export type SteamImportEntry = { game: GameSummary; status: ListStatus; minutes?: number };

/**
 * Importação da Steam: jogos novos entram na seção escolhida; os que já estão na lista
 * mantêm a seção e só atualizam as horas. Serve também para importar uma lista de nomes (sem horas).
 * Jogo ainda não lançado só entra como "Quero jogar". Conectado, vai tudo numa chamada só.
 */
export function importToList(entries: SteamImportEntry[]): void {
  const list = { ...(listStore.get() ?? {}) };
  const now = Date.now();
  const changed: ListItem[] = [];
  for (const { game, status: wanted, minutes } of entries) {
    const prev = list[game.slug];
    const steamMinutes = minutesOf(minutes);
    const status: ListStatus = allowedStatuses(game, now).includes(wanted) ? wanted : "desejo";
    const item: ListItem = prev
      ? { ...prev, ...(steamMinutes !== undefined ? { steamMinutes } : {}) }
      : {
          ...pickSummary(game),
          status,
          addedAt: now,
          ...(status === "zerei" ? { finishedAt: now } : {}),
          ...(status === "quero" ? { position: now } : {}),
          ...(steamMinutes !== undefined ? { steamMinutes } : {}),
        };
    list[game.slug] = item;
    changed.push(item);
  }
  if (changed.length === 0) return;
  listStore.set(list);
  cloud.saveMany(changed);
}

/** Define (centavos) ou apaga (`null`) o preço-alvo de um jogo já salvo. */
export function setTarget(slug: string, cents: number | null): void {
  const list = listStore.get() ?? {};
  const item = list[slug];
  if (!item) return;
  const next: ListItem = { ...item };
  if (cents === null) delete next.target;
  else next.target = cents;
  listStore.set({ ...list, [slug]: next });
  cloud.saveItem(next);
}

const backlogKey = (i: ListItem) => i.position ?? i.addedAt;

/** "Quero jogar" na ordem da pessoa: posição, ou a data em que foi salvo para os jogos antigos. */
export function backlogOrder(items: ListItem[]): ListItem[] {
  return [...items].sort((a, b) => backlogKey(a) - backlogKey(b) || a.slug.localeCompare(b.slug));
}

/** Sobe (-1) ou desce (1) um jogo no "Quero jogar", trocando de lugar com o vizinho. */
export function moveInBacklog(slug: string, dir: -1 | 1): void {
  const list = listStore.get() ?? {};
  const order = backlogOrder(Object.values(list).filter((i) => i.status === "quero"));
  const i = order.findIndex((x) => x.slug === slug);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return;
  const a = order[i];
  const b = order[j];
  let posA = backlogKey(b);
  const posB = backlogKey(a);
  // Mesma posição (salvos no mesmo instante): abre espaço para a troca valer.
  if (posA === posB) {
    posA = dir === -1 ? posB - 1 : posB + 1;
  }
  const nextA = { ...a, position: posA };
  const nextB = { ...b, position: posB };
  listStore.set({ ...list, [a.slug]: nextA, [b.slug]: nextB });
  cloud.saveItem(nextA);
  cloud.saveItem(nextB);
}

/** Põe um jogo do "Quero jogar" no topo da fila. */
export function moveToTopOfBacklog(slug: string): void {
  const list = listStore.get() ?? {};
  const item = list[slug];
  if (!item || item.status !== "quero") return;
  const order = backlogOrder(Object.values(list).filter((i) => i.status === "quero"));
  if (order[0]?.slug === slug) return;
  const next = { ...item, position: backlogKey(order[0]) - 1 };
  listStore.set({ ...list, [slug]: next });
  cloud.saveItem(next);
}

export function removeFromList(slug: string): void {
  const list = listStore.get() ?? {};
  if (!(slug in list)) return;
  const next = { ...list };
  delete next[slug];
  listStore.set(next);
  cloud.removeItem(slug);
}

/** Troca a lista inteira (importar uma lista compartilhada). Conectado, a conta acompanha. */
export function replaceList(next: ListMap): void {
  const prev = listStore.get() ?? {};
  listStore.set(next);
  for (const slug of Object.keys(prev)) if (!(slug in next)) cloud.removeItem(slug);
  for (const item of Object.values(next)) cloud.saveItem(item);
}

/** Cópia da conta (vinda do servidor): valida e grava sem reenviar. */
export function setListFromCloud(items: unknown[]): void {
  const out: ListMap = {};
  for (const v of items) {
    const slug = isRecord(v) && typeof v.slug === "string" ? v.slug : "";
    const item = slug ? parseItem(slug, v) : null;
    if (item) out[slug] = item;
  }
  listStore.set(out);
}

export function useList(): ListMap | null {
  return listStore.useValue();
}

/** `undefined` = ainda não lido; `null` = fora da lista. */
export function useListItem(slug: string): ListItem | null | undefined {
  const list = useList();
  if (list === null) return undefined;
  return list[slug] ?? null;
}
