import "server-only";
import { getCandidatosClube } from "@/lib/catalog/catalog";
import type { Db } from "@/lib/conta/dados";
import { ensureClub } from "./dados";

/** Cria o que a data pede, com os candidatos vindos do IGDB. */
export const ensureClubNow = (db: Db, now = Date.now()) => ensureClub(db, now, () => getCandidatosClube());
