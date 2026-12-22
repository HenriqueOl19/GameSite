import "server-only";
import { unstable_cache } from "next/cache";
import { get, PRICE_REVALIDATE } from "./precos";
import type { StoreIds, Subscription } from "./types";

// Listas públicas do catálogo do Game Pass no Brasil: todos os jogos de console e de PC.
const GAME_PASS_LISTS = ["f6f1f99f-9b49-4ccd-b3bf-4d9767a77f5e", "fdd9e2a7-0fee-49f6-ad69-4354098401ff"];
const BIG_ID = /^[0-9A-Z]{12}$/;

/** Ids da Microsoft Store da lista (o 1º item é o cabeçalho da lista). */
export function parseGamePassList(json: unknown): string[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((i) => {
    const id = (i as { id?: unknown } | null)?.id;
    return typeof id === "string" && BIG_ID.test(id) ? [id] : [];
  });
}

/** A página do jogo na PS Store oferece "baixar com o PS Plus" quando ele está no catálogo (Extra/Premium). */
export function hasPsPlusCatalog(html: string): boolean {
  return html.includes('"type":"UPSELL_PS_PLUS_GAME_CATALOG"');
}

/** Ids do Game Pass (console + PC), guardados por 6 h. Falha: lista vazia (não guardada). */
export function getGamePassIds(): Promise<string[]> {
  return unstable_cache(
    async () => {
      const lists = await Promise.all(
        GAME_PASS_LISTS.map(async (id) => parseGamePassList(await get(`https://catalog.gamepass.com/sigls/v2?id=${id}&language=pt-br&market=BR`, "json"))),
      );
      const ids = [...new Set(lists.flat())];
      if (ids.length === 0) throw new Error("Game Pass vazio");
      return ids;
    },
    ["gamepass-v1"],
    { revalidate: PRICE_REVALIDATE },
  )().catch(() => [] as string[]);
}

function inPsPlus(conceptId: string): Promise<boolean> {
  return unstable_cache(
    async () => hasPsPlusCatalog(String(await get(`https://store.playstation.com/pt-br/concept/${conceptId}`, "text"))),
    ["psplus-v1", conceptId],
    { revalidate: PRICE_REVALIDATE },
  )().catch(() => false);
}

/** Assinaturas em que o jogo está incluso. Uma fonte fora do ar só fica de fora. */
export async function getAssinaturas(ids: StoreIds): Promise<Subscription[]> {
  const [gamePass, psPlus] = await Promise.all([
    ids.xbox ? getGamePassIds().then((list) => list.includes(ids.xbox!)) : false,
    ids.playstation ? inPsPlus(ids.playstation) : false,
  ]);
  return [...(gamePass ? (["game-pass"] as const) : []), ...(psPlus ? (["ps-plus"] as const) : [])];
}
