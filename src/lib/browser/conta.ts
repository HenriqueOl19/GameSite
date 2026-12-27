"use client";

import { useSyncExternalStore } from "react";
import type { Provider } from "@/lib/conta/config";
import { deleteAuthUser, signOutAuth } from "./authClient";
import { listStore, setListFromCloud } from "./lista";
import { clearGoals, syncGoals } from "./metas";
import { syncTaste } from "./gosto";
import { syncPlatforms } from "./plataformas";
import { setCloudUser } from "./nuvem";
import { recentStore, setRecentFromCloud } from "./vistos";

export type ContaUser = { name: string; email: string; image: string | null; handle?: string };
export type ContaState =
  | { status: "loading" }
  | { status: "off" }
  | { status: "anon"; providers: Provider[] }
  | { status: "user"; providers: Provider[]; user: ContaUser };

/** E-mail da conta com que este navegador já juntou a lista (o 1º login junta; os seguintes só copiam). */
export const SYNC_KEY = "gamesite:conta-sinc";

let state: ContaState = { status: "loading" };
const listeners = new Set<() => void>();
export const contaStore = {
  get: () => state,
  set: (next: ContaState) => {
    state = next;
    listeners.forEach((l) => l());
  },
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
const LOADING: ContaState = { status: "loading" };
export const useConta = (): ContaState => useSyncExternalStore(contaStore.subscribe, contaStore.get, () => LOADING);

const PROVIDERS: Provider[] = ["google", "discord"];
const providersOf = (v: unknown): Provider[] => (Array.isArray(v) ? PROVIDERS.filter((p) => v.includes(p)) : []);

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function applyDados(dados: unknown): void {
  const d = (dados ?? {}) as { lista?: unknown; vistos?: unknown };
  setListFromCloud(Array.isArray(d.lista) ? d.lista : []);
  setRecentFromCloud(Array.isArray(d.vistos) ? d.vistos : []);
}

/** Lê a sessão e, com alguém conectado, sincroniza a lista e os vistos. Falhas deixam o site só com o navegador. */
export async function loadConta(): Promise<void> {
  let body: { enabled?: boolean; providers?: unknown; user?: ContaUser | null; dados?: unknown };
  try {
    const res = await fetch("/api/conta", { cache: "no-store" });
    body = await res.json();
  } catch {
    contaStore.set({ status: "off" });
    return;
  }
  if (!body?.enabled) {
    contaStore.set({ status: "off" });
    return;
  }
  const providers = providersOf(body.providers);
  const u = body.user;
  if (!u || typeof u.email !== "string") {
    setCloudUser(null);
    contaStore.set({ status: "anon", providers });
    return;
  }
  const user: ContaUser = {
    name: String(u.name ?? ""),
    email: u.email,
    image: typeof u.image === "string" ? u.image : null,
    ...(typeof u.handle === "string" ? { handle: u.handle } : {}),
  };
  let firstLogin = false;
  try {
    firstLogin = storage()?.getItem(SYNC_KEY) !== user.email;
    if (firstLogin) {
      const res = await fetch("/api/conta/sincronizar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lista: Object.values(listStore.get() ?? {}), vistos: recentStore.get() ?? [] }),
      });
      if (!res.ok) throw new Error(String(res.status));
      applyDados(await res.json());
      storage()?.setItem(SYNC_KEY, user.email);
    } else {
      applyDados(body.dados);
    }
    setCloudUser(user.email);
    await syncGoals(firstLogin);
    await syncPlatforms();
    await syncTaste();
  } catch {
    // Sem sincronizar agora: as mudanças ficam no navegador e entram no próximo 1º login.
    setCloudUser(null);
  }
  contaStore.set({ status: "user", providers, user });
}

function clearLocal(): void {
  setCloudUser(null);
  listStore.set({});
  recentStore.set([]);
  clearGoals();
  storage()?.removeItem(SYNC_KEY);
}

const providersNow = () => (state.status === "user" || state.status === "anon" ? state.providers : []);

/** Sair: encerra a sessão e apaga a cópia deste navegador (pode ser um computador compartilhado). */
export async function signOutConta(): Promise<void> {
  const providers = providersNow();
  try {
    await signOutAuth();
  } finally {
    clearLocal();
    contaStore.set({ status: "anon", providers });
  }
}

/** Exclui a conta e os jogos dela; o navegador também fica limpo. Lança erro se a exclusão falhar. */
export async function deleteConta(): Promise<void> {
  const providers = providersNow();
  await deleteAuthUser();
  clearLocal();
  contaStore.set({ status: "anon", providers });
}
