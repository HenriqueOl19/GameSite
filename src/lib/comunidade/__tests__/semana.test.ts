import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { weeklyFinished, WEEK_MS } from "../semana";
import { testDb } from "./setup";

let db: Db;
const NOW = Date.UTC(2026, 11, 24, 12);
const game = (slug: string) =>
  JSON.stringify({ id: slug.length, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [] });
const done = (user: string, slug: string, finishedAt: number | null, status = "zerei") =>
  db.query(`insert into list_items (user_id, slug, status, added_at, game, finished_at) values ($1, $2, $3, 1, $4, $5)`, [user, slug, status, game(slug), finishedAt]);

beforeEach(async () => {
  db = await testDb();
});

describe("mais zerados da semana", () => {
  it("conta pessoas por jogo zerado nos últimos 7 dias, do mais zerado para o menos", async () => {
    await done("u1", "hades", NOW - 1000);
    await done("u2", "hades", NOW - 2 * 86_400_000);
    await done("u3", "celeste", NOW - 3 * 86_400_000);
    const out = await weeklyFinished(db, NOW);
    expect(out.map((r) => [r.game.slug, r.count])).toEqual([["hades", 2], ["celeste", 1]]);
    expect(out[0].game.name).toBe("HADES");
  });

  it("ignora zerados há mais de 7 dias, sem data e quem não zerou", async () => {
    await done("u1", "hades", NOW - WEEK_MS - 1);
    await done("u2", "celeste", null);
    await done("u3", "soma", NOW - 1000, "jogando");
    await done("u4", "bastion", NOW + 86_400_000);
    expect(await weeklyFinished(db, NOW)).toEqual([]);
  });

  it("respeita o limite", async () => {
    for (const s of ["a1", "b22", "c333"]) await done("u1", s, NOW - 1000);
    expect(await weeklyFinished(db, NOW, 2)).toHaveLength(2);
  });
});
