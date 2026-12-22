"use client";

import { useSyncExternalStore } from "react";

export type LocalStore<T> = {
  /** Valor atual; `null` = ainda não lido (no servidor, sempre `null`). */
  get(): T | null;
  set(next: T): void;
  subscribe(cb: () => void): () => void;
  useValue(): T | null;
};

/**
 * Valor guardado no localStorage, com cache em memória.
 * - No servidor e na hidratação o valor é `null` (não lido), então o HTML não depende do navegador.
 * - JSON inválido ou fora do formato vira `empty`.
 * - Se o localStorage lançar erro (modo privado), o valor fica só em memória.
 * - O evento `storage` mantém as abas sincronizadas.
 */
export function createLocalStore<T>(
  key: string,
  parse: (raw: unknown) => T | null,
  empty: T,
  serialize: (value: T) => unknown = (v) => v,
): LocalStore<T> {
  const listeners = new Set<() => void>();
  let value: T | null = null;

  const read = (): T => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return empty;
      return parse(JSON.parse(raw)) ?? empty;
    } catch {
      return empty;
    }
  };

  const notify = () => listeners.forEach((cb) => cb());

  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key !== null && e.key !== key) return;
      value = read();
      notify();
    });
  }

  const store: LocalStore<T> = {
    get() {
      if (typeof window === "undefined") return null;
      if (value === null) value = read();
      return value;
    },
    set(next) {
      value = next;
      try {
        window.localStorage.setItem(key, JSON.stringify(serialize(next)));
      } catch {
        // Sem localStorage: fica só em memória nesta aba.
      }
      notify();
    },
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    useValue() {
      return useSyncExternalStore(store.subscribe, store.get, () => null);
    },
  };
  return store;
}

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
