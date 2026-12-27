"use client";

import type { GameSummary } from "@/lib/catalog/types";

/** Envia as mudanças para a conta de quem está conectado (sem conta, não faz nada). */
let cloudUser: string | null = null;

export function setCloudUser(user: string | null): void {
  cloudUser = user;
}

function send(url: string, method: string, body?: unknown): void {
  if (!cloudUser) return;
  // Falha de rede não desfaz a mudança local; a próxima visita traz a versão da conta.
  const payload = body === undefined ? undefined : JSON.stringify(body);
  fetch(url, {
    method,
    headers: payload === undefined ? undefined : { "content-type": "application/json" },
    body: payload,
    // keepalive (sobrevive a fechar a aba) só aceita até 64 KB; a importação da Steam passa disso.
    keepalive: (payload?.length ?? 0) < 60_000,
  }).catch(() => {});
}

type Item = GameSummary & { status: string; addedAt: number; target?: number; finishedAt?: number; position?: number; steamMinutes?: number };

export const cloud = {
  saveItem: (item: Item) => send("/api/conta/lista", "PUT", item),
  /** Muitos de uma vez (importação): a sincronização junta tudo numa chamada. */
  saveMany: (items: Item[]) => send("/api/conta/sincronizar", "POST", { lista: items, vistos: [] }),
  removeItem: (slug: string) => send(`/api/conta/lista?jogo=${encodeURIComponent(slug)}`, "DELETE"),
  recordView: (item: GameSummary & { viewedAt: number }) => send("/api/conta/vistos", "POST", item),
  clearViews: () => send("/api/conta/vistos", "DELETE"),
  saveGoal: (year: number, target: number | null) => send("/api/conta/metas", "PUT", { year, target }),
  setShowGoal: (showGoal: boolean) => send("/api/conta/metas", "PUT", { showGoal }),
  savePlatforms: (platforms: string[]) => send("/api/conta/plataformas", "PUT", { platforms }),
  saveTaste: (gosto: unknown) => send("/api/conta/gosto", "PUT", { gosto }),
};
