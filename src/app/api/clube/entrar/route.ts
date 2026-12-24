import { joinClub } from "@/lib/clube/dados";
import { ensureClubNow } from "@/lib/clube/rota";
import { json, noContent, withUser } from "@/lib/conta/rota";

/** Entrar no clube deste mês. */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const now = Date.now();
    await ensureClubNow(db, now);
    return (await joinClub(db, user.id, now)) ? noContent() : json({ error: "sem jogo do mês" }, 409);
  });
}
