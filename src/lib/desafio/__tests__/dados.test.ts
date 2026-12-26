import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { testDb } from "@/lib/comunidade/__tests__/setup";
import { dayStats, recordResult } from "../dados";

let db: Db;
beforeEach(async () => {
  db = await testDb();
});

describe("contagens do desafio", () => {
  it("soma quem jogou, quem acertou e em quantas tentativas", async () => {
    await recordResult(db, "2026-12-26", 3);
    await recordResult(db, "2026-12-26", 3);
    await recordResult(db, "2026-12-26", 1);
    await recordResult(db, "2026-12-26", 0);
    await recordResult(db, "2026-12-25", 2);
    expect(await dayStats(db, "2026-12-26")).toEqual({ played: 4, solved: 3, distribution: [1, 0, 2, 0, 0, 0] });
  });

  it("dia sem ninguém", async () => {
    expect(await dayStats(db, "2026-12-26")).toEqual({ played: 0, solved: 0, distribution: [0, 0, 0, 0, 0, 0] });
  });
});
