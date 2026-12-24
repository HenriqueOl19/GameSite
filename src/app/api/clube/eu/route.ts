import { getMyClub, voteResults } from "@/lib/clube/dados";
import { clubMonth, nextMonth } from "@/lib/clube/datas";
import { json, withUser } from "@/lib/conta/rota";

/** Meu estado no clube: { member, vote, results } (o resultado da votação só para quem já votou). */
export async function GET(request: Request) {
  return withUser(request, async (user, db) => {
    const now = Date.now();
    const me = await getMyClub(db, user.id, now);
    const results = me.vote ? await voteResults(db, nextMonth(clubMonth(now))) : null;
    return json({ ...me, results });
  });
}
