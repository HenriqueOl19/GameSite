import { json, readJson } from "@/lib/conta/rota";
import { isDay, isRightGuess } from "@/lib/desafio/dia";
import { todayPuzzle } from "@/lib/desafio/hoje";
import { validSlug } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";

/**
 * Confere um palpite: { dia, slug, nome } ou { dia, desistir: true }.
 * A resposta só vem quando acerta ou quando acabam as tentativas.
 */
export async function POST(request: Request) {
  const v = await readJson(request);
  if (!isRecord(v) || !isDay(v.dia)) return json({ error: "inválido" }, 400);
  const giveUp = v.desistir === true;
  if (!giveUp && (!validSlug(v.slug) || typeof v.nome !== "string" || v.nome.length > 200)) return json({ error: "inválido" }, 400);
  let puzzle;
  try {
    puzzle = await todayPuzzle(Date.now());
  } catch {
    puzzle = null;
  }
  if (!puzzle) return json({ error: "indisponível" }, 503);
  if (v.dia !== puzzle.day) return json({ error: "o desafio mudou" }, 409);
  const { game } = puzzle;
  const answer = { slug: game.slug, name: game.name, coverUrl: game.coverUrl, year: game.year };
  const correct = !giveUp && isRightGuess(game, { slug: v.slug as string, name: v.nome as string });
  return json(correct || giveUp ? { correct, answer } : { correct: false });
}
