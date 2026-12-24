"use client";

import { useSyncExternalStore } from "react";
import { parseGoals, validGoal, validYear, type Goals } from "@/lib/metas/validar";
import { createLocalStore } from "./localStore";
import { cloud } from "./nuvem";

/** Metas do ano (jogos a zerar), guardadas no navegador e, com conta, na conta. */
export const goalsStore = createLocalStore<Goals>(
  "gamesite:metas",
  (raw) => (typeof raw === "object" && raw !== null && (raw as { v?: unknown }).v === 1 ? parseGoals((raw as { metas?: unknown }).metas) : null),
  {},
  (metas) => ({ v: 1, metas }),
);

/** "Mostrar minha meta no perfil público" (só existe com conta; null = ainda não lido). */
let showGoal: boolean | null = null;
const listeners = new Set<() => void>();
export const showGoalStore = {
  get: () => showGoal,
  set: (v: boolean | null) => {
    showGoal = v;
    listeners.forEach((l) => l());
  },
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export const useGoals = () => goalsStore.useValue();
export const useShowGoal = () => useSyncExternalStore(showGoalStore.subscribe, showGoalStore.get, () => null);

/** Define (ou, com null, apaga) a meta de um ano. */
export function setGoal(year: number, target: number | null): void {
  if (!validYear(year) || (target !== null && !validGoal(target))) return;
  const next = { ...(goalsStore.get() ?? {}) };
  if (target === null) delete next[year];
  else next[year] = target;
  goalsStore.set(next);
  cloud.saveGoal(year, target);
}

export function setShowGoalPref(on: boolean): void {
  showGoalStore.set(on);
  cloud.setShowGoal(on);
}

/** Depois do login: o 1º neste navegador junta as metas daqui; os seguintes trazem as da conta. Falha mantém as daqui. */
export async function syncGoals(firstLogin: boolean): Promise<void> {
  try {
    const res = firstLogin
      ? await fetch("/api/conta/metas", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ goals: goalsStore.get() ?? {} }) })
      : await fetch("/api/conta/metas", { cache: "no-store" });
    if (!res.ok) return;
    const body = (await res.json()) as { goals?: unknown; showGoal?: unknown };
    goalsStore.set(parseGoals(body.goals));
    showGoalStore.set(body.showGoal === true);
  } catch {
    // Sem rede: fica a meta do navegador.
  }
}

/** Sair da conta: apaga a cópia deste navegador. */
export function clearGoals(): void {
  goalsStore.set({});
  showGoalStore.set(null);
}
