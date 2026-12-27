import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { testDb } from "@/lib/comunidade/__tests__/setup";
import { setPlatforms, getPlatforms } from "@/lib/plataformas/dados";
import { EMPTY_GOSTO } from "../gosto";
import { getTaste, setTaste } from "../dados";

describe("gosto na conta", () => {
  let db: Db;
  beforeEach(async () => {
    db = await testDb();
  });

  it("sem nada salvo, devolve null; depois devolve o que foi guardado", async () => {
    expect(await getTaste(db, "u1")).toBeNull();
    const g = { ...EMPTY_GOSTO, gosta: ["rpg"], evita: ["esporte"], amados: [{ id: 1, slug: "celeste", name: "Celeste", coverUrl: null }], feitoEm: 5 };
    await setTaste(db, "u1", g);
    expect(await getTaste(db, "u1")).toEqual(g);
  });

  it("descarta o que não for válido e não mexe nos consoles", async () => {
    await setPlatforms(db, "u1", ["pc"]);
    await setTaste(db, "u1", { ...EMPTY_GOSTO, gosta: ["rpg", "nao-existe"] });
    expect((await getTaste(db, "u1"))?.gosta).toEqual(["rpg"]);
    expect(await getPlatforms(db, "u1")).toEqual(["pc"]);
  });
});
