"use client";

import { EMPTY_GOSTO, parseGosto, serializeGosto, toggleLoved, toggleStyle, type Gosto, type LovedGame } from "@/lib/perfil/gosto";
import { createLocalStore } from "./localStore";

/** O gosto da pessoa (estilos, jogos amados) e se ela já fez a configuração. */
export const gostoStore = createLocalStore<Gosto>("gamesite:gosto", parseGosto, EMPTY_GOSTO, serializeGosto);

export const useGosto = () => gostoStore.useValue();

const update = (fn: (g: Gosto) => Gosto) => gostoStore.set(fn(gostoStore.get() ?? EMPTY_GOSTO));

export const toggleGostoStyle = (slug: string, list: "gosta" | "evita") => update((g) => toggleStyle(g, slug, list));
export const toggleLovedGame = (game: LovedGame) => update((g) => toggleLoved(g, game));
export const finishOnboarding = () => update((g) => ({ ...g, feitoEm: Date.now(), puladoEm: null }));
export const skipOnboarding = () => update((g) => ({ ...g, puladoEm: Date.now() }));
