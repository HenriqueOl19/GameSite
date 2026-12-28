import { getAuth } from "@/lib/conta/auth";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { json, noContent, optionalUser, readJson, withUser } from "@/lib/conta/rota";
import { isRecord } from "@/lib/isRecord";
import {
  MAX_PER_HOUR,
  countRecentSubmissions,
  deleteReview,
  getMyReview,
  hasFinished,
  listReviews,
  logSubmission,
  upsertReview,
} from "@/lib/avaliacoes/dados";
import { checkRules } from "@/lib/moderacao/regras";
import { ModerationUnavailable, moderate, moderationEnabled } from "@/lib/moderacao/openai";
import { GAME_SLUG } from "@/lib/catalog/slug";

const SLUG = GAME_SLUG;
const validSlug = (s: unknown): s is string => typeof s === "string" && SLUG.test(s) && s.length <= 120;
const EMPTY = { enabled: false, average: null, count: 0, reviews: [], next: null, me: null };

/** Avaliações do jogo (?jogo=slug&desde=posição), abertas a todos; conectado, também a sua e se pode avaliar. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const slug = params.get("jogo");
  if (!validSlug(slug)) return json({ error: "jogo inválido" }, 400);
  const desde = Number(params.get("desde"));
  if (!getAuth()) return json(EMPTY);
  try {
    const db = getPool() as unknown as Db;
    const user = await optionalUser(request);
    const page = await listReviews(db, slug, user?.id ?? null, Number.isInteger(desde) && desde > 0 ? desde : 0);
    let me = null;
    if (user) {
      const [canReview, review] = await Promise.all([hasFinished(db, user.id, slug), getMyReview(db, user.id, slug)]);
      me = canReview ? { canReview, review } : { canReview, reason: "zerei", review };
    }
    return json({ enabled: moderationEnabled(), ...page, me });
  } catch {
    return json({ error: "indisponível" }, 503);
  }
}

const fail = (status: number, error: string, message: string) => json({ error, message }, status);

/** Cria ou edita a sua avaliação: só quem zerou; regras, limite por hora e moderação antes de salvar. */
export async function PUT(request: Request) {
  return withUser(request, async (user, db) => {
    if (!moderationEnabled()) return fail(503, "verificacao", "Não deu para verificar agora. Tente em alguns minutos.");
    const v = await readJson(request);
    if (
      !isRecord(v) ||
      !validSlug(v.jogo) ||
      typeof v.gameName !== "string" ||
      !v.gameName.trim() ||
      typeof v.body !== "string" ||
      !Number.isInteger(v.stars) ||
      (v.stars as number) < 1 ||
      (v.stars as number) > 5
    )
      return fail(400, "invalido", "Confira a nota e o texto.");
    if (!(await hasFinished(db, user.id, v.jogo))) return fail(403, "zerei", "Marque o jogo como Zerei na sua lista para avaliar.");
    if ((await countRecentSubmissions(db, user.id)) >= MAX_PER_HOUR) return fail(429, "limite", "Muitos envios. Tente daqui a pouco.");
    await logSubmission(db, user.id);
    const rules = checkRules(v.body);
    if (!rules.ok) return fail(400, "regra", rules.message);
    try {
      if ((await moderate(rules.text)) === "flagged")
        return fail(422, "moderacao", "Sua avaliação foi barrada por conter conteúdo ofensivo ou perigoso. Reescreva sem isso.");
    } catch (err) {
      if (err instanceof ModerationUnavailable) return fail(503, "verificacao", "Não deu para verificar agora. Tente em alguns minutos.");
      throw err;
    }
    const review = await upsertReview(db, user.id, { slug: v.jogo, gameName: v.gameName.trim().slice(0, 200), stars: v.stars as number, body: rules.text });
    return json({ review });
  });
}

/** Apaga a sua avaliação do jogo (?jogo=slug). */
export async function DELETE(request: Request) {
  return withUser(request, async (user, db) => {
    const slug = new URL(request.url).searchParams.get("jogo");
    if (!validSlug(slug)) return json({ error: "jogo inválido" }, 400);
    await deleteReview(db, user.id, slug);
    return noContent();
  });
}
