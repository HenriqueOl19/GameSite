"use client";

import { isRecord } from "@/lib/isRecord";
import { EMPTY_GOSTO, keepStyle, parseGosto, rejectGame, serializeGosto, toggleLoved, toggleStyle, type Gosto, type LovedGame } from "@/lib/perfil/gosto";
import { createLocalStore } from "./localStore";
import { cloud } from "./nuvem";

/** O gosto da pessoa (estilos, jogos amados) e se ela já fez a configuração. */
export const gostoStore = createLocalStore<Gosto>("gamesite:gosto", parseGosto, EMPTY_GOSTO, serializeGosto);

export const useGosto = () => gostoStore.useValue();

function update(fn: (g: Gosto) => Gosto): void {
  const next = fn(gostoStore.get() ?? EMPTY_GOSTO);
  gostoStore.set(next);
  cloud.saveTaste(next);
}

/** Tem algo a guardar: estilos, jogos amados, ou já terminou/pulou a configuração. */
const hasTaste = (g: Gosto) =>
  g.gosta.length > 0 || g.evita.length > 0 || g.amados.length > 0 || g.feitoEm !== null || g.puladoEm !== null;

/** Depois do login: a conta com gosto manda; se ela não tem, recebe o daqui. Falha mantém o daqui. */
export async function syncTaste(): Promise<void> {
  try {
    const res = await fetch("/api/conta/gosto", { cache: "no-store" });
    if (!res.ok) return;
    const body = (await res.json()) as { gosto?: unknown };
    const fromAccount = isRecord(body.gosto) ? parseGosto({ ...body.gosto, v: 1 }) : null;
    const local = gostoStore.get() ?? EMPTY_GOSTO;
    if (fromAccount && hasTaste(fromAccount)) gostoStore.set(fromAccount);
    else if (hasTaste(local)) cloud.saveTaste(local);
  } catch {
    // Sem rede: fica o daqui.
  }
}

export const toggleGostoStyle = (slug: string, list: "gosta" | "evita") => update((g) => toggleStyle(g, slug, list));
export const toggleLovedGame = (game: LovedGame) => update((g) => toggleLoved(g, game));
/** "Não curti": devolve o estilo a perguntar ("quer ver menos?"), se houver. */
export function rejectGameAction(game: { slug: string; genres: string[] }): string | null {
  let ask: string | null = null;
  update((g) => {
    const r = rejectGame(g, game);
    ask = r.ask;
    return r.gosto;
  });
  return ask;
}
export const keepStyleAction = (slug: string) => update((g) => keepStyle(g, slug));
export const avoidStyleAction = (slug: string) => update((g) => (g.evita.includes(slug) ? g : toggleStyle(g, slug, "evita")));
export const finishOnboarding = () => update((g) => ({ ...g, feitoEm: Date.now(), puladoEm: null }));
export const skipOnboarding = () => update((g) => ({ ...g, puladoEm: Date.now() }));
