"use client";

import type { PlatformFamily } from "@/lib/catalog/types";
import { parsePlatforms } from "@/lib/plataformas/validar";
import { createLocalStore, isRecord } from "./localStore";
import { cloud } from "./nuvem";

/** Os consoles que a pessoa tem; o site dá destaque a eles. */
export const myPlatformsStore = createLocalStore<PlatformFamily[]>(
  "gamesite:plataformas",
  (raw) => (isRecord(raw) && raw.v === 1 ? parsePlatforms(raw.plataformas) : null),
  [],
  (plataformas) => ({ v: 1, plataformas }),
);

/** O convite "Em quais plataformas você joga?" já foi fechado. */
export const platformPromptStore = createLocalStore<boolean>("gamesite:plataformas-convite", (raw) => raw === true, false);

export const useMyPlatforms = () => myPlatformsStore.useValue();

export function setMyPlatforms(platforms: PlatformFamily[]): void {
  const next = parsePlatforms(platforms);
  myPlatformsStore.set(next);
  cloud.savePlatforms(next);
}

export function toggleMyPlatform(family: PlatformFamily): void {
  const now = myPlatformsStore.get() ?? [];
  setMyPlatforms(now.includes(family) ? now.filter((f) => f !== family) : [...now, family]);
}

export function dismissPlatformPrompt(): void {
  platformPromptStore.set(true);
}

/** Depois do login: a conta com consoles manda; se ela não tem, recebe os daqui. Falha mantém os daqui. */
export async function syncPlatforms(): Promise<void> {
  try {
    const res = await fetch("/api/conta/plataformas", { cache: "no-store" });
    if (!res.ok) return;
    const body = (await res.json()) as { platforms?: unknown };
    const fromAccount = parsePlatforms(body.platforms);
    const local = myPlatformsStore.get() ?? [];
    if (fromAccount.length > 0) myPlatformsStore.set(fromAccount);
    else if (local.length > 0) cloud.savePlatforms(local);
  } catch {
    // Sem rede: ficam os daqui.
  }
}
