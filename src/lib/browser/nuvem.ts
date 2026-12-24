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
  fetch(url, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    keepalive: true,
  }).catch(() => {});
}

type Item = GameSummary & { status: string; addedAt: number; target?: number; finishedAt?: number; position?: number };

export const cloud = {
  saveItem: (item: Item) => send("/api/conta/lista", "PUT", item),
  removeItem: (slug: string) => send(`/api/conta/lista?jogo=${encodeURIComponent(slug)}`, "DELETE"),
  recordView: (item: GameSummary & { viewedAt: number }) => send("/api/conta/vistos", "POST", item),
  clearViews: () => send("/api/conta/vistos", "DELETE"),
};
