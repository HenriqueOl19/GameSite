"use client";

import type { GameSummary, PlatformFamily } from "@/lib/catalog/types";
import { createLocalStore, isRecord } from "./localStore";

export type ListStatus = "quero" | "jogando" | "zerei";
export type ListItem = GameSummary & { status: ListStatus; addedAt: number };
type ListMap = Record<string, ListItem>;

export const LIST_STATUS_LABEL: Record<ListStatus, string> = { quero: "Quero jogar", jogando: "Jogando", zerei: "Zerei" };

const STATUSES = Object.keys(LIST_STATUS_LABEL) as ListStatus[];
const FAMILIES: PlatformFamily[] = ["pc", "playstation", "xbox", "nintendo", "mobile"];
const numOrNull = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function parseItem(slug: string, v: unknown): ListItem | null {
  if (!isRecord(v) || typeof v.slug !== "string" || v.slug !== slug || !v.slug) return null;
  if (typeof v.id !== "number" || typeof v.name !== "string") return null;
  if (!STATUSES.includes(v.status as ListStatus)) return null;
  return {
    id: v.id,
    slug: v.slug,
    name: v.name,
    coverUrl: typeof v.coverUrl === "string" ? v.coverUrl : null,
    year: numOrNull(v.year),
    rating: numOrNull(v.rating),
    genres: Array.isArray(v.genres) ? v.genres.filter((g): g is string => typeof g === "string") : [],
    platformFamilies: Array.isArray(v.platformFamilies)
      ? v.platformFamilies.filter((p): p is PlatformFamily => FAMILIES.includes(p as PlatformFamily))
      : [],
    status: v.status as ListStatus,
    addedAt: numOrNull(v.addedAt) ?? 0,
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
    id: game.id,
    slug: game.slug,
    name: game.name,
    coverUrl: game.coverUrl,
    year: game.year,
    rating: game.rating,
    genres: game.genres,
    platformFamilies: game.platformFamilies,
    status,
    addedAt: prev?.addedAt ?? Date.now(),
  };
  listStore.set({ ...list, [game.slug]: item });
}

export function removeFromList(slug: string): void {
  const list = listStore.get() ?? {};
  if (!(slug in list)) return;
  const next = { ...list };
  delete next[slug];
  listStore.set(next);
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
