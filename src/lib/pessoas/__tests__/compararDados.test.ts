import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { testDb } from "@/lib/comunidade/__tests__/setup";
import { getComparison } from "../compararDados";

let db: Db;
const game = (slug: string) => JSON.stringify({ id: 1, slug, name: slug.toUpperCase(), coverUrl: `https://img/${slug}.jpg`, year: 2020, rating: 80, genres: [], platformFamilies: [] });
const item = (user: string, slug: string, status: string, addedAt = 1) =>
  db.query(`insert into list_items (user_id, slug, status, added_at, game) values ($1, $2, $3, $4, $5)`, [user, slug, status, addedAt, game(slug)]);
const review = (user: string, slug: string, stars: number, status = "visible") =>
  db.query(`insert into reviews (user_id, slug, game_name, stars, body, status) values ($1, $2, $3, $4, 'Texto de avaliação bem completo.', $5)`, [user, slug, slug.toUpperCase(), stars, status]);

beforeEach(async () => {
  db = await testDb();
});

describe("comparar com outra pessoa", () => {
  it("compara as duas listas, com as notas das avaliações visíveis", async () => {
    await db.query(`insert into profile_settings (user_id, show_list) values ('u2', true)`);
    await item("u1", "hades", "zerei", 2);
    await item("u1", "celeste", "quero", 3);
    await item("u2", "hades", "zerei");
    await item("u2", "celeste", "zerei");
    await review("u1", "hades", 5);
    await review("u2", "hades", 4);
    await review("u2", "celeste", 2, "hidden");
    const r = await getComparison(db, "u1", "u2");
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    expect(r.person).toEqual({ handle: "pessoa-n-u2", name: "Pessoa N.", image: null });
    expect(r.result.common).toBe(2);
    expect(r.result.bothFinished.map((g) => g.slug)).toEqual(["hades"]);
    expect(r.result.theyFinishedYouWant[0]).toEqual({ slug: "celeste", name: "CELESTE", coverUrl: "https://img/celeste.jpg" });
    expect(r.result.ratings).toEqual([{ slug: "hades", name: "HADES", coverUrl: "https://img/hades.jpg", mine: 5, theirs: 4 }]);
  });

  it("lista escondida, a própria pessoa ou perfil inexistente", async () => {
    expect((await getComparison(db, "u1", "u2")).status).toBe("hidden");
    expect((await getComparison(db, "u1", "u1")).status).toBe("self");
    expect((await getComparison(db, "u1", "zzzz")).status).toBe("missing");
  });
});
