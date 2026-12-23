import { useSyncExternalStore } from "react";

/** Mensagem do último login que falhou, mostrada pelo LoginErrorToast. */
let message: string | null = null;
const listeners = new Set<() => void>();

function set(next: string | null): void {
  if (next === message) return;
  message = next;
  listeners.forEach((l) => l());
}

export const setLoginError = (text: string): void => set(text);
export const clearLoginError = (): void => set(null);
export const getLoginError = (): string | null => message;

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useLoginError(): string | null {
  return useSyncExternalStore(subscribe, getLoginError, () => null);
}
