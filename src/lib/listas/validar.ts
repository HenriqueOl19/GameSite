import { cleanGame } from "@/lib/conta/itens";
import { isRecord } from "@/lib/isRecord";
import { checkRules } from "@/lib/moderacao/regras";
import type { ListInput } from "./dados";

export const MIN_GAMES = 2;
export const MAX_GAMES = 100;
export const LIMITS = { title: [5, 80], description: 1000, note: 300 } as const;

type Parsed = { ok: true; value: ListInput } | { ok: false; message: string };
const no = (message: string): Parsed => ({ ok: false, message });

/** Confere o formato e as regras de texto (sem a moderação, que vem depois). */
export function parseListInput(v: unknown): Parsed {
  if (!isRecord(v) || typeof v.title !== "string" || !Array.isArray(v.items)) return no("Confira o título e os jogos.");
  const title = checkRules(v.title, { min: LIMITS.title[0], max: LIMITS.title[1], minWords: 1, singleLine: true });
  if (!title.ok) return no(`Título: ${title.message}`);
  let description = "";
  if (typeof v.description === "string" && v.description.trim()) {
    const d = checkRules(v.description, { min: 10, max: LIMITS.description, minWords: 2 });
    if (!d.ok) return no(`Descrição: ${d.message}`);
    description = d.text;
  }
  const items: ListInput["items"] = [];
  const seen = new Set<string>();
  for (const it of v.items.slice(0, MAX_GAMES + 1)) {
    const game = isRecord(it) ? cleanGame(it.game) : null;
    if (!game) return no("Algum jogo da lista está com problema. Remova e adicione de novo.");
    if (seen.has(game.slug)) continue;
    seen.add(game.slug);
    let note = "";
    if (isRecord(it) && typeof it.note === "string" && it.note.trim()) {
      const n = checkRules(it.note, { min: 1, max: LIMITS.note, minWords: 1 });
      if (!n.ok) return no(`Comentário de ${game.name}: ${n.message}`);
      note = n.text;
    }
    items.push({ game, note });
  }
  if (items.length < MIN_GAMES) return no(`Adicione pelo menos ${MIN_GAMES} jogos.`);
  if (items.length > MAX_GAMES) return no(`Use no máximo ${MAX_GAMES} jogos.`);
  return { ok: true, value: { title: title.text, description, numbered: v.numbered === true, isPublic: v.isPublic !== false, items } };
}

/** Texto que vai para a moderação: título, descrição e comentários juntos. */
export const moderationText = (l: ListInput) => [l.title, l.description, ...l.items.map((i) => i.note)].filter(Boolean).join("\n\n");
