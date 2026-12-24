"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Notice } from "@/lib/avisos/dados";
import { useConta } from "./conta";

export type { Notice };
export type NoticesState = { status: "idle" | "ok" | "error"; items: Notice[]; unread: number };

/** De quanto em quanto tempo o sininho pergunta por avisos novos com a aba visível. */
export const POLL_MS = 5 * 60_000;

const IDLE: NoticesState = { status: "idle", items: [], unread: 0 };
let state: NoticesState = IDLE;
const listeners = new Set<() => void>();
function set(next: NoticesState) {
  state = next;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function isNotice(v: unknown): v is Notice {
  const n = v as Notice;
  return typeof n === "object" && n !== null && typeof n.id === "number" && typeof n.text === "string" && typeof n.href === "string";
}

/** Limites pedidos pelos componentes na tela (sininho 20, página 100): a busca usa o maior. */
const activeLimits: number[] = [];
const currentLimit = () => Math.max(20, ...activeLimits);

/** Busca os avisos (até o maior limite pedido na tela). Falha mantém o que já havia. */
export async function refreshNotices(): Promise<void> {
  const limit = currentLimit();
  try {
    const res = await fetch(`/api/avisos?limite=${limit}`, { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    const body = (await res.json()) as { items?: unknown; unread?: unknown };
    const items = Array.isArray(body.items) ? body.items.filter(isNotice) : [];
    set({ status: "ok", items, unread: typeof body.unread === "number" ? body.unread : 0 });
  } catch {
    set({ ...state, status: state.status === "ok" ? "ok" : "error" });
  }
}

/** Marca um aviso (id) ou todos como lidos: muda na hora e avisa o servidor. */
export async function markNoticesRead(id?: number): Promise<void> {
  const target = state.items.find((n) => n.id === id);
  if (id !== undefined && (!target || target.read)) return;
  set({
    ...state,
    items: state.items.map((n) => (id === undefined || n.id === id ? { ...n, read: true } : n)),
    unread: id === undefined ? 0 : Math.max(0, state.unread - 1),
  });
  try {
    await fetch("/api/avisos/lidos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(id === undefined ? {} : { id }) });
  } catch {
    // Na próxima busca o servidor corrige.
  }
}

/** Avisos de quem está conectado: busca ao entrar, a cada 5 minutos com a aba visível e ao voltar para a aba. */
export function useNotices(limit = 20): NoticesState & { signedIn: boolean } {
  const conta = useConta();
  const signedIn = conta.status === "user";
  const notices = useSyncExternalStore(subscribe, () => state, () => IDLE);
  useEffect(() => {
    if (!signedIn) {
      set(IDLE);
      return;
    }
    activeLimits.push(limit);
    void refreshNotices();
    const tick = () => {
      if (document.visibilityState === "visible") void refreshNotices();
    };
    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      activeLimits.splice(activeLimits.indexOf(limit), 1);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [signedIn, limit]);
  return { ...notices, signedIn };
}
