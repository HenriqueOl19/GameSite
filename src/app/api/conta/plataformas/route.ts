import { isRecord } from "@/lib/isRecord";
import { json, readJson, withUser } from "@/lib/conta/rota";
import { getPlatforms, setPlatforms } from "@/lib/plataformas/dados";
import { parsePlatforms } from "@/lib/plataformas/validar";

/** Os consoles de quem está conectado: { platforms }. */
export async function GET(request: Request) {
  return withUser(request, async (user, db) => json({ platforms: await getPlatforms(db, user.id) }));
}

/** Troca a lista: { platforms: ["playstation", ...] }. */
export async function PUT(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    if (!isRecord(v) || !Array.isArray(v.platforms)) return json({ error: "inválido" }, 400);
    const platforms = parsePlatforms(v.platforms);
    await setPlatforms(db, user.id, platforms);
    return json({ platforms });
  });
}
