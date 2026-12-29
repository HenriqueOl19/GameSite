"use client";

import { EMPTY_TIERS, parseTiers, type Tiers } from "@/lib/tierlist/tiers";
import { createLocalStore } from "./localStore";

/** Tier list dos zerados, guardada só neste navegador. */
export const tierStore = createLocalStore<Tiers>("gamesite:tierlist", parseTiers, EMPTY_TIERS, (tiers) => ({ v: 1, tiers }));
