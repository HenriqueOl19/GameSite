import { follow, isFollowing, listFollows, unfollow } from "@/lib/avisos/seguir";
import { getJogo } from "@/lib/catalog/catalog";
import { json, readJson, withUser } from "@/lib/conta/rota";
import { validSlug } from "@/lib/forum/publicar";
import { isRecord } from "@/lib/isRecord";

/** ?jogo=slug → {following}; sem jogo → {follows} (os jogos seguidos). */
export async function GET(request: Request) {
  return withUser(request, async (user, db) => {
    const slug = new URL(request.url).searchParams.get("jogo");
    if (slug === null) return json({ follows: await listFollows(db, user.id) });
    if (!validSlug(slug)) return json({ error: "jogo inválido" }, 400);
    return json({ following: await isFollowing(db, user.id, slug) });
  });
}

/** Segue ({jogo, on: true}, confirmando o jogo no catálogo) ou deixa de seguir ({on: false}). */
export async function PUT(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    if (!isRecord(v) || !validSlug(v.jogo) || typeof v.on !== "boolean") return json({ error: "inválido" }, 400);
    if (!v.on) {
      await unfollow(db, user.id, v.jogo);
      return json({ following: false });
    }
    const game = await getJogo(v.jogo);
    if (!game) return json({ error: "jogo não encontrado" }, 404);
    await follow(db, user.id, { slug: game.slug, name: game.name, coverUrl: game.coverUrl });
    return json({ following: true });
  });
}
