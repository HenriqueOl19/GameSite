import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { follow, followerIds, isFollowing, listFollows, unfollow } from "../seguir";
import { testDb } from "./helpers";

let db: Db;
beforeEach(async () => {
  db = await testDb();
});

const hades = { slug: "hades-ii", name: "Hades II", coverUrl: "https://img/h.jpg" };

describe("seguir jogos", () => {
  it("segue, lista e deixa de seguir", async () => {
    await follow(db, "u1", hades);
    await follow(db, "u1", { ...hades, name: "Hades 2" });
    await follow(db, "u1", { slug: "celeste", name: "Celeste", coverUrl: null });
    expect(await isFollowing(db, "u1", "hades-ii")).toBe(true);
    expect(await listFollows(db, "u1")).toEqual([
      { slug: "celeste", name: "Celeste", coverUrl: null },
      { slug: "hades-ii", name: "Hades 2", coverUrl: "https://img/h.jpg" },
    ]);
    await unfollow(db, "u1", "hades-ii");
    expect(await isFollowing(db, "u1", "hades-ii")).toBe(false);
  });

  it("lista quem segue, menos quem causou o aviso", async () => {
    await follow(db, "u1", hades);
    await follow(db, "u2", hades);
    expect((await followerIds(db, "hades-ii")).sort()).toEqual(["u1", "u2"]);
    expect(await followerIds(db, "hades-ii", "u1")).toEqual(["u2"]);
    expect(await followerIds(db, "celeste")).toEqual([]);
  });

  it("some com a conta", async () => {
    await follow(db, "u1", hades);
    await db.query(`delete from "user" where id = 'u1'`);
    expect(await followerIds(db, "hades-ii")).toEqual([]);
  });
});
