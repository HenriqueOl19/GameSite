import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import {
  adminDeleteReview,
  countRecentSubmissions,
  deleteReview,
  getMyReview,
  hasFinished,
  listHidden,
  listReviews,
  logSubmission,
  reportReview,
  restoreReview,
  upsertReview,
} from "../dados";

let db: Db;
let pg: PGlite;
const BODY = "Jogo muito bom, recomendo para todo mundo.";
const input = (slug: string, stars: number, body = BODY) => ({ slug, gameName: slug.toUpperCase(), stars, body });

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(`create table "user" (id text primary key, name text not null default '', image text);`);
  await pg.exec(readFileSync("scripts/conta.sql", "utf8"));
  const users = Array.from({ length: 14 }, (_, i) => `('u${i + 1}', 'Pessoa Numero${i + 1}', null)`).join(",");
  await pg.exec(`insert into "user" (id, name, image) values ${users};`);
  db = pg as unknown as Db;
});

describe("avaliações no banco", () => {
  it("uma por pessoa por jogo: editar troca o texto", async () => {
    await upsertReview(db, "u1", input("hades", 4));
    const r = await upsertReview(db, "u1", input("hades", 5, "Mudei de ideia, é perfeito do início ao fim."));
    expect(r).toMatchObject({ stars: 5, body: "Mudei de ideia, é perfeito do início ao fim.", author: "Pessoa N.", mine: true, hidden: false });
    const list = await listReviews(db, "hades", null);
    expect(list.count).toBe(1);
    expect(list.reviews[0].mine).toBe(false);
    expect(await getMyReview(db, "u1", "hades")).toMatchObject({ stars: 5 });
    expect(await getMyReview(db, "u2", "hades")).toBeNull();
  });

  it("média só das visíveis", async () => {
    await upsertReview(db, "u1", input("hades", 4));
    await upsertReview(db, "u2", input("hades", 5));
    expect(await listReviews(db, "hades", null)).toMatchObject({ average: 4.5, count: 2 });
    expect(await listReviews(db, "celeste", null)).toMatchObject({ average: null, count: 0, reviews: [], next: null });
  });

  it("páginas de 10 por posição, mais novas primeiro no empate", async () => {
    for (let i = 1; i <= 12; i++) await upsertReview(db, `u${i}`, input("hades", 3));
    const p1 = await listReviews(db, "hades", null);
    expect(p1.reviews).toHaveLength(10);
    expect(p1.reviews[0].author).toBe("Pessoa N.");
    expect(p1.next).not.toBeNull();
    expect(p1.next).toBe(10);
    const p2 = await listReviews(db, "hades", null, p1.next!);
    expect(p2.reviews).toHaveLength(2);
    expect(p2.next).toBeNull();
    expect(new Set([...p1.reviews, ...p2.reviews].map((r) => r.id)).size).toBe(12);
  });

  it("3 denúncias de pessoas diferentes escondem; o autor ainda vê", async () => {
    const r = await upsertReview(db, "u1", input("hades", 1));
    expect(await reportReview(db, "u1", r.id)).toBe("own");
    expect(await reportReview(db, "u2", 99999)).toBe("missing");
    for (let i = 0; i < 3; i++) expect(await reportReview(db, "u2", r.id)).toBe("ok");
    expect((await listReviews(db, "hades", null)).count).toBe(1);
    await reportReview(db, "u3", r.id);
    await reportReview(db, "u4", r.id);
    expect(await listReviews(db, "hades", "u2")).toMatchObject({ count: 0, reviews: [] });
    const mine = await listReviews(db, "hades", "u1");
    expect(mine.count).toBe(0);
    expect(mine.reviews).toEqual([expect.objectContaining({ id: r.id, hidden: true, mine: true })]);
    // editar não reexibe
    await upsertReview(db, "u1", input("hades", 2));
    expect((await getMyReview(db, "u1", "hades"))!.hidden).toBe(true);
    expect(await listHidden(db)).toEqual([expect.objectContaining({ id: r.id, slug: "hades", gameName: "HADES", stars: 2, reports: 3 })]);
    await restoreReview(db, r.id);
    expect((await listReviews(db, "hades", null)).count).toBe(1);
    expect(await listHidden(db)).toEqual([]);
    // denúncias zeradas: precisa de 3 novas
    await reportReview(db, "u2", r.id);
    expect((await listReviews(db, "hades", null)).count).toBe(1);
  });

  it("apagar: pelo autor, pelo admin e com a conta", async () => {
    const a = await upsertReview(db, "u1", input("hades", 4));
    await deleteReview(db, "u1", "hades");
    expect((await listReviews(db, "hades", null)).count).toBe(0);
    const b = await upsertReview(db, "u2", input("hades", 4));
    await adminDeleteReview(db, b.id);
    expect((await listReviews(db, "hades", null)).count).toBe(0);
    await upsertReview(db, "u3", input("hades", 4));
    await pg.exec(`delete from "user" where id = 'u3'`);
    expect((await listReviews(db, "hades", null)).count).toBe(0);
    expect(a.id).not.toBe(b.id);
  });

  it("só quem zerou", async () => {
    const add = (status: string) =>
      db.query(`insert into list_items (user_id, slug, status, added_at, game) values ('u1', $1, $2, 1, '{}')`, [`j-${status}`, status]);
    await add("zerei");
    await add("jogando");
    expect(await hasFinished(db, "u1", "j-zerei")).toBe(true);
    expect(await hasFinished(db, "u1", "j-jogando")).toBe(false);
    expect(await hasFinished(db, "u2", "j-zerei")).toBe(false);
  });

  it("conta envios da última hora", async () => {
    expect(await countRecentSubmissions(db, "u1")).toBe(0);
    await logSubmission(db, "u1");
    await logSubmission(db, "u1");
    await db.query(`insert into submission_log (user_id, created_at) values ('u1', now() - interval '2 hours'), ('u1', now() - interval '3 days')`);
    expect(await countRecentSubmissions(db, "u1")).toBe(2);
    await logSubmission(db, "u1");
    const { rows } = await db.query<{ n: number }>(`select count(*)::int as n from submission_log where user_id = 'u1'`);
    expect(rows[0].n).toBe(4);
  });
});
