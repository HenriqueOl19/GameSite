import { removeItemDb, saveItemDb } from "@/lib/conta/dados";
import { parseContaItem } from "@/lib/conta/itens";
import { json, noContent, readJson, withUser } from "@/lib/conta/rota";
import { GAME_SLUG } from "@/lib/catalog/slug";

const SLUG = GAME_SLUG;

/** Salva (ou troca a situação/preço-alvo de) um jogo da lista. */
export async function PUT(request: Request) {
  return withUser(request, async (user, db) => {
    const item = parseContaItem(await readJson(request));
    if (!item) return json({ error: "jogo inválido" }, 400);
    await saveItemDb(db, user.id, item);
    return noContent();
  });
}

/** Tira um jogo da lista (?jogo=slug). */
export async function DELETE(request: Request) {
  return withUser(request, async (user, db) => {
    const slug = new URL(request.url).searchParams.get("jogo") ?? "";
    if (!SLUG.test(slug) || slug.length > 120) return json({ error: "jogo inválido" }, 400);
    await removeItemDb(db, user.id, slug);
    return noContent();
  });
}
