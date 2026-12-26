import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { json, noContent, readJson, sameOrigin } from "@/lib/conta/rota";
import { recordResult } from "@/lib/desafio/dados";
import { challengeDay, isDay, MAX_TRIES } from "@/lib/desafio/dia";
import { isRecord } from "@/lib/isRecord";

/** Conta o resultado de hoje, sem identificar ninguém: { dia, tentativas } (0 = não acertou). */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "origem" }, 403);
  const v = await readJson(request);
  const tries = isRecord(v) ? v.tentativas : null;
  if (!isRecord(v) || !isDay(v.dia) || !Number.isInteger(tries) || (tries as number) < 0 || (tries as number) > MAX_TRIES) return json({ error: "inválido" }, 400);
  if (v.dia !== challengeDay(Date.now())) return json({ error: "o desafio mudou" }, 409);
  const db = getPool();
  if (!db) return json({ error: "indisponível" }, 503);
  try {
    await recordResult(db as unknown as Db, v.dia, tries as number);
    return noContent();
  } catch {
    return json({ error: "indisponível" }, 503);
  }
}
