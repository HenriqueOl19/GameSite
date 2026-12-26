import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { testDb } from "@/lib/comunidade/__tests__/setup";
import { parsePlatforms } from "../validar";
import { getPlatforms, setPlatforms } from "../dados";

describe("validar plataformas", () => {
  it("só as conhecidas, sem repetir, na ordem do site", () => {
    expect(parsePlatforms(["xbox", "playstation", "xbox", "atari", 3])).toEqual(["playstation", "xbox"]);
    expect(parsePlatforms("pc")).toEqual([]);
    expect(parsePlatforms(null)).toEqual([]);
  });
});

describe("plataformas na conta", () => {
  let db: Db;
  beforeEach(async () => {
    db = await testDb();
  });

  it("guarda e devolve; sem nada, lista vazia", async () => {
    expect(await getPlatforms(db, "u1")).toEqual([]);
    await setPlatforms(db, "u1", ["nintendo", "playstation"]);
    expect(await getPlatforms(db, "u1")).toEqual(["playstation", "nintendo"]);
    await setPlatforms(db, "u1", []);
    expect(await getPlatforms(db, "u1")).toEqual([]);
  });

  it("não mexe nas outras preferências do perfil", async () => {
    await db.query(`insert into profile_settings (user_id, show_list) values ('u1', true)`);
    await setPlatforms(db, "u1", ["pc"]);
    const r = await db.query<{ show_list: boolean }>(`select show_list from profile_settings where user_id = 'u1'`);
    expect(r.rows[0].show_list).toBe(true);
  });
});
