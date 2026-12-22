"use client";

import type { GameSummary } from "@/lib/catalog/types";
import { parseGameSummary, pickSummary } from "./gameSummary";
import { createLocalStore, isRecord } from "./localStore";
import { cloud } from "./nuvem";

export type ListStatus = "quero" | "jogando" | "desejo" | "zerei";
/** `target`: preço-alvo em centavos (lista de desejos), quando a pessoa define. */
export type ListItem = GameSummary & { status: ListStatus; addedAt: number; target?: number };
export type ListMap = Record<string, ListItem>;

export const LIST_STATUS_LABEL: Record<ListStatus, string> = {
  quero: "Quero jogar",
  jogando: "Jogando",
  desejo: "Lista de desejos",
  zerei: "Zerei",
};

const STATUSES = Object.keys(LIST_STATUS_LABEL) as ListStatus[];

function parseItem(slug: string, v: unknown): ListItem | null {
  const g = parseGameSummary(v);
  if (!g || g.slug !== slug || !isRecord(v) || !STATUSES.includes(v.status as ListStatus)) return null;
  const target = Number.isInteger(v.target) && (v.target as number) > 0 && (v.target as number) <= 9_999_999 ? (v.target as number) : undefined;
  return {
    ...g,
    status: v.status as ListStatus,
    addedAt: typeof v.addedAt === "number" && Number.isFinite(v.addedAt) ? v.addedAt : 0,
    ...(target ? { target } : {}),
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
  const list = listStore.get() ?? {};
  const prev = list[game.slug];
  const item: ListItem = {
    ...pickSummary(game),
    status,
    addedAt: prev?.addedAt ?? Date.now(),
    ...(prev?.target ? { target: prev.target } : {}),
  };
  listStore.set({ ...list, [game.slug]: item });
  cloud.saveItem(item);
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
