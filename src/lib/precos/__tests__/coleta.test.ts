import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/conta/dados";
import type { StoreIds, StorePrice } from "../types";
import { collectDaily } from "../coleta";
import { getHistory, watchGame } from "../historico";

let db: Db;
const IDS: StoreIds = { steam: 1, gog: null, gogUrl: null, xbox: null, playstation: null, nintendoUrl: null, appStore: null };
const steam = (final: number): StorePrice => ({ store: "steam", label: "Steam", url: "https://x", final, initial: 9999, discountPercent: 0, free: false });
const TODAY = "2026-12-23";

beforeEach(async () => {
  const pg = new PGlite();
  await pg.exec(`create table "user" (id text primary key, name text not null default '', image text);`);
  await pg.exec(readFileSync("scripts/conta.sql", "utf8"));
  await pg.exec(`insert into "user" (id) values ('u1');`);
  db = pg as unknown as Db;
});

const deps = (over: Partial<Parameters<typeof collectDaily>[1]> = {}) => ({
  popular: vi.fn(async () => [{ slug: "em-alta", name: "Em Alta", storeIds: IDS }]),
  lookup: vi.fn(async (slug: string) => ({ slug, name: slug.toUpperCase(), storeIds: IDS })),
  prices: vi.fn(async () => [steam(4999)]),
  now: () => 0,
  ...over,
});

describe("coleta diária", () => {
  it("acompanha os populares e os das listas, grava o preço de hoje e marca coletado", async () => {
    await db.query(`insert into list_items (user_id, slug, status, added_at, game) values ('u1', 'desejado', 'desejo', 1, '{}')`);
    const d = deps();
    const r = await collectDaily(db, d, { today: TODAY, deadline: 1000 });
    expect(r).toMatchObject({ checked: 2, remaining: 0 });
    expect(d.lookup).toHaveBeenCalledWith("desejado");
    expect((await getHistory(db, "em-alta", TODAY)).points).toEqual([{ store: "steam", day: TODAY, final: 4999, initial: 9999 }]);
    expect((await getHistory(db, "desejado", TODAY)).points).toHaveLength(1);

    vi.mocked(d.prices).mockClear();
    const again = await collectDaily(db, d, { today: TODAY, deadline: 1000 });
    expect(again.checked).toBe(0);
    expect(d.prices).not.toHaveBeenCalled();
  });

  it("para no prazo e continua depois pelos que faltaram", async () => {
    for (const s of ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n"]) await watchGame(db, { slug: s, name: s, storeIds: IDS });
    let t = 0;
    const d = deps({ popular: vi.fn(async () => []), now: () => t });
    vi.mocked(d.prices).mockImplementation(async () => {
      t += 100;
      return [steam(4999)];
    });
    const r = await collectDaily(db, d, { today: TODAY, deadline: 50 });
    expect(r.checked).toBeGreaterThan(0);
    expect(r.remaining).toBeGreaterThan(0);
    const r2 = await collectDaily(db, deps({ popular: vi.fn(async () => []) }), { today: TODAY, deadline: 1e9 });
    expect(r.checked + r2.checked).toBe(14);
    expect(r2.remaining).toBe(0);
  });

  it("falha de uma loja ou dos populares não derruba a coleta", async () => {
    await watchGame(db, { slug: "ruim", name: "Ruim", storeIds: IDS });
    await watchGame(db, { slug: "bom", name: "Bom", storeIds: IDS });
    const d = deps({
      popular: vi.fn(async () => {
        throw new Error("IGDB fora");
      }),
      prices: vi.fn(async (ids: StoreIds) => {
        void ids;
        throw new Error("loja fora");
      }),
    });
    const r = await collectDaily(db, d, { today: TODAY, deadline: 1000 });
    expect(r.checked).toBe(2);
    expect(r.remaining).toBe(0);
  });
});
