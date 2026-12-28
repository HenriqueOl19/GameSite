import "server-only";
import { MAX_PER_HOUR, countRecentSubmissions, logSubmission } from "@/lib/avaliacoes/dados";
import type { Db } from "@/lib/conta/dados";
import { json } from "@/lib/conta/rota";
import { checkRules } from "@/lib/moderacao/regras";
import { ModerationUnavailable, moderate, moderationEnabled } from "@/lib/moderacao/openai";
import { GAME_SLUG } from "@/lib/catalog/slug";

export const SLUG = GAME_SLUG;
export const validSlug = (s: unknown): s is string => typeof s === "string" && SLUG.test(s) && s.length <= 120;
export const validId = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;
export const fail = (status: number, error: string, message: string) => json({ error, message }, status);

const UNAVAILABLE = () => fail(503, "verificacao", "Não deu para verificar agora. Tente em alguns minutos.");

/** Antes de ler o corpo: a verificação precisa estar ligada. */
export const moderationOff = (): Response | null => (moderationEnabled() ? null : UNAVAILABLE());

/** Limite de envios (somando avaliações e fórum); registra a tentativa. */
export async function spendSubmission(db: Db, userId: string): Promise<Response | null> {
  if ((await countRecentSubmissions(db, userId)) >= MAX_PER_HOUR) return fail(429, "limite", "Muitos envios. Tente daqui a pouco.");
  await logSubmission(db, userId);
  return null;
}

type Checked<T> = { ok: true; value: T } | { ok: false; response: Response };

/** Regras de cada campo + uma chamada à moderação com tudo junto. */
export async function verifyPost<T extends { title?: string; body: string }>(kind: "topic" | "reply", post: T): Promise<Checked<T>> {
  let title: string | undefined;
  if (kind === "topic") {
    const t = checkRules(post.title ?? "", { min: 10, max: 120, minWords: 2, singleLine: true });
    if (!t.ok) return { ok: false, response: fail(400, "regra", t.message) };
    title = t.text;
  }
  const b = kind === "topic" ? checkRules(post.body, { min: 20, max: 5000, minWords: 4 }) : checkRules(post.body, { min: 10, max: 2000, minWords: 2 });
  if (!b.ok) return { ok: false, response: fail(400, "regra", b.message) };
  try {
    const verdict = await moderate(title ? `${title}\n\n${b.text}` : b.text);
    if (verdict === "flagged")
      return { ok: false, response: fail(422, "moderacao", "Seu post foi barrado por conter conteúdo ofensivo ou perigoso. Reescreva sem isso.") };
  } catch (err) {
    if (err instanceof ModerationUnavailable) return { ok: false, response: UNAVAILABLE() };
    throw err;
  }
  return { ok: true, value: { ...post, ...(title !== undefined ? { title } : {}), body: b.text } };
}
