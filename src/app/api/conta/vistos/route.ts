import { clearRecentDb, recordRecentDb } from "@/lib/conta/dados";
import { parseContaVisto } from "@/lib/conta/itens";
import { json, noContent, readJson, withUser } from "@/lib/conta/rota";

/** Registra um jogo visto. */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const visto = parseContaVisto(await readJson(request));
    if (!visto) return json({ error: "jogo inválido" }, 400);
    await recordRecentDb(db, user.id, visto);
    return noContent();
  });
}

/** Limpa os vistos recentemente. */
export async function DELETE(request: Request) {
  return withUser(request, async (user, db) => {
    await clearRecentDb(db, user.id);
    return noContent();
  });
}
