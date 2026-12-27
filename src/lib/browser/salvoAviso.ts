"use client";

import { useSyncExternalStore } from "react";
import type { ListStatus } from "./lista";

/** O último "Jogo salvo" a avisar (em memória, só nesta aba). */
export type SavedNotice = { id: number; name: string; status: ListStatus };

let current: SavedNotice | null = null;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Chamado quando a pessoa salva um jogo com o coração ou o menu de salvar. */
export function announceSaved(name: string, status: ListStatus): void {
  current = { id: ++seq, name, status };
  emit();
}

export function clearSavedNotice(): void {
  current = null;
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useSavedNotice(): SavedNotice | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
