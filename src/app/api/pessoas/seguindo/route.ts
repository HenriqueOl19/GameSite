import { json, withUser } from "@/lib/conta/rota";
import { getFeed, getFollowing } from "@/lib/pessoas/dados";

/** Quem a pessoa segue e o que essas pessoas andaram fazendo. */
export async function GET(request: Request) {
  return withUser(request, async (user, db) => {
    const [following, feed] = await Promise.all([getFollowing(db, user.id), getFeed(db, user.id, Date.now())]);
    return json({ following, feed });
  });
}
