import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import type { StoreIds, StorePrice } from "../types";
import {
  getHistory,
  lowestNowFor,
  markChecked,
  pruneWatches,
  recordPrices,
  saoPauloDay,
  staleWatches,
  summarize,
  touchListed,
  unwatchedListSlugs,
  watchGame,
  type HistoryPoint,
} from "../historico";

let db: Db;
const IDS: StoreIds = { steam: 1, gog: null, gogUrl: null, xbox: null, playstation: null, nintendoUrl: null, appStore: null };
const price = (store: StorePrice["store"], final: number, initial = final, free = false): StorePrice => ({
  store, label: store, url: "https://x", final, initial, discountPercent: initial > final ? Math.round((1 - final / initial) * 100) : 0, free,
});

beforeEach(async () => {
  const pg = new PGlite();
  await pg.exec(`create table "user" (id text primary key, name text not null default '', image text);`);
  await pg.exec(readFileSync("scripts/conta.sql", "utf8"));
  await pg.exec(`insert into "user" (id) values ('u1');`);
  db = pg as unknown as Db;
});

describe("dia de Brasília", () => {
  it("usa o fuso de São Paulo", () => {
    expect(saoPauloDay(new Date("2026-12-24T02:30:00Z"))).toBe("2026-12-23");
    expect(saoPauloDay(new Date("2026-12-24T03:30:00Z"))).toBe("2026-12-24");
  });
});

describe("gravar e ler o histórico", () => {
  it("uma linha por loja por dia; a última gravação do dia vence; grátis não entra", async () => {
    await recordPrices(db, "hades", [price("steam", 4999, 9999), price("gog", 5999)], "2026-12-20");
    await recordPrices(db, "hades", [price("steam", 3999, 9999), price("xbox", 0, 0, true)], "2026-12-20");
    await recordPrices(db, "hades", [price("steam", 9999)], "2026-12-21");
    const h = await getHistory(db, "hades", "2026-12-21");
    expect(h.since).toBe("2026-12-20");
    expect(h.points).toEqual([
      { store: "gog", day: "2026-12-20", final: 5999, initial: 5999 },
      { store: "steam", day: "2026-12-20", final: 3999, initial: 9999 },
      { store: "steam", day: "2026-12-21", final: 9999, initial: 9999 },
    ]);
  });

  it("só os últimos 90 dias, mas 'since' é o primeiro dia de todos", async () => {
    await recordPrices(db, "hades", [price("steam", 1000)], "2026-01-01");
    await recordPrices(db, "hades", [price("steam", 2000)], "2026-12-01");
    const h = await getHistory(db, "hades", "2026-12-21");
    expect(h.since).toBe("2026-01-01");
    expect(h.points.map((p) => p.day)).toEqual(["2026-12-01"]);
    expect(await getHistory(db, "nada", "2026-12-21")).toEqual({ since: null, points: [] });
  });
});

describe("resumo", () => {
  const pts = (rows: [string, string, number, number][]): HistoryPoint[] =>
    rows.map(([store, day, final, initial]) => ({ store: store as HistoryPoint["store"], day, final, initial }));

  it("menor preço, preço normal (mediana dos cheios) e se hoje é o menor", () => {
    const s = summarize(
      pts([
        ["steam", "2026-12-01", 9999, 9999],
        ["steam", "2026-12-10", 4999, 9999],
        ["gog", "2026-12-10", 8999, 8999],
        ["steam", "2026-12-21", 4999, 9999],
        ["gog", "2026-12-21", 8999, 8999],
      ]),
      "2026-12-21",
    )!;
    expect(s.days).toBe(3);
    expect(s.lowest).toEqual({ final: 4999, store: "steam", day: "2026-12-21" });
    expect(s.usual).toBe(9999);
    expect(s.lowestNow).toBe(true);
  });

  it("hoje mais caro que o mínimo: lowestNow falso; sem pontos: null", () => {
    const s = summarize(pts([["steam", "2026-12-10", 4999, 9999], ["steam", "2026-12-21", 9999, 9999]]), "2026-12-21")!;
    expect(s.lowest).toEqual({ final: 4999, store: "steam", day: "2026-12-10" });
    expect(s.lowestNow).toBe(false);
    expect(summarize([], "2026-12-21")).toBeNull();
  });

  it("sem preço hoje: compara com o último dia que tem", () => {
    const s = summarize(pts([["steam", "2026-12-10", 4999, 9999]]), "2026-12-21")!;
    expect(s.lowestNow).toBe(true);
  });

  it("preço que nunca mudou não é \"menor preço\"", () => {
    const s = summarize(pts([["steam", "2026-12-10", 9999, 9999], ["steam", "2026-12-21", 9999, 9999]]), "2026-12-21")!;
    expect(s.lowestNow).toBe(false);
  });
});

describe("jogos acompanhados", () => {
  it("acompanha, lista os mais antigos sem coleta hoje e marca coletado", async () => {
    await watchGame(db, { slug: "a", name: "A", storeIds: IDS });
    await watchGame(db, { slug: "b", name: "B", storeIds: IDS });
    await markChecked(db, "a", "2026-12-20");
    let stale = await staleWatches(db, "2026-12-21", 10);
    expect(stale.map((w) => w.slug)).toEqual(["b", "a"]);
    expect(stale[0].storeIds).toEqual(IDS);
    await markChecked(db, "b", "2026-12-21");
    stale = await staleWatches(db, "2026-12-21", 10);
    expect(stale.map((w) => w.slug)).toEqual(["a"]);
  });

  it("jogos das listas sem acompanhamento; tocar mantém; sem visita por 60 dias sai", async () => {
    await db.query(`insert into list_items (user_id, slug, status, added_at, game) values ('u1', 'na-lista', 'desejo', 1, '{}'), ('u1', 'ja', 'zerei', 1, '{}')`);
    await watchGame(db, { slug: "ja", name: "Já", storeIds: IDS });
    expect(await unwatchedListSlugs(db, 10)).toEqual(["na-lista"]);
    await watchGame(db, { slug: "velho", name: "Velho", storeIds: IDS });
    await db.query(`update price_watch set last_seen_at = now() - interval '61 days'`);
    await touchListed(db);
    await pruneWatches(db);
    const left = await db.query<{ slug: string }>(`select slug from price_watch order by slug`);
    expect(left.rows.map((r) => r.slug)).toEqual(["ja"]);
  });
});

describe("menor preço agora, para a lista de desejos", () => {
  it("só jogos com 7+ dias de dados cujo menor preço de hoje empata com o mínimo", async () => {
    for (let d = 10; d <= 16; d++) await recordPrices(db, "barato", [price("steam", d === 16 ? 2999 : 5999)], `2026-12-${d}`);
    for (let d = 10; d <= 16; d++) await recordPrices(db, "caro", [price("steam", d === 12 ? 1999 : 5999)], `2026-12-${d}`);
    for (let d = 14; d <= 16; d++) await recordPrices(db, "novo", [price("steam", 1999)], `2026-12-${d}`);
    expect(await lowestNowFor(db, ["barato", "caro", "novo", "nada"], "2026-12-16")).toEqual(["barato"]);
  });
});
