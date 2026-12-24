import { listNotices } from "@/lib/avisos/dados";
import { json, withUser } from "@/lib/conta/rota";

const DEFAULT = 20;
const MAX = 100;

/** Avisos de quem está conectado (?limite, padrão 20, até 100) e quantos não foram lidos. */
export async function GET(request: Request) {
  return withUser(request, async (user, db) => {
    const n = Number(new URL(request.url).searchParams.get("limite"));
    const limit = Number.isInteger(n) && n > 0 ? Math.min(n, MAX) : DEFAULT;
    return json(await listNotices(db, user.id, limit));
  });
}
