import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { formatBRL } from "@/lib/precos/formato";
import { listNotices } from "../dados";
import { releaseAlerts, targetAlerts, type ReleasedGame } from "../diario";
import { follow } from "../seguir";
import { testDb } from "./helpers";

let db: Db;
beforeEach(async () => {
  db = await testDb();
});

const game = (slug: string, name: string) => ({ id: 1, slug, name, coverUrl: `https://img/${slug}.jpg`, year: 2026, rating: null, genres: [], platformFamilies: [] });
async function addItem(user: string, slug: string, status: string, target: number | null, name = slug) {
  await db.query(`insert into list_items (user_id, slug, status, added_at, target, game) values ($1, $2, $3, 1, $4, $5)`, [user, slug, status, target, JSON.stringify(game(slug, name))]);
}
async function price(slug: string, day: string, store: string, final: number) {
  await db.query(`insert into price_history (slug, store, day, final, initial) values ($1, $2, $3, $4, 9990)`, [slug, store, day, final]);
}
const notices = async (u: string) => (await listNotices(db, u, 20)).items;

describe("preço-alvo", () => {
  it("avisa uma vez quando o menor preço do dia chega ao alvo", async () => {
    await addItem("u1", "hades-ii", "desejo", 6000, "Hades II");
    await price("hades-ii", "2026-12-23", "steam", 5990);
    await price("hades-ii", "2026-12-23", "gog", 7990);
    expect(await targetAlerts(db, "2026-12-23")).toBe(1);
    const [n] = await notices("u1");
    expect(n).toMatchObject({
      kind: "alvo",
      text: `Hades II chegou a ${formatBRL(5990)} (seu alvo: ${formatBRL(6000)})`,
      href: "/jogo/hades-ii",
      image: "https://img/hades-ii.jpg",
    });

    await price("hades-ii", "2026-12-24", "steam", 5500);
    expect(await targetAlerts(db, "2026-12-24")).toBe(0);
    expect(await notices("u1")).toHaveLength(1);
  });

  it("volta a avisar depois que o preço passa do alvo e cai de novo", async () => {
    await addItem("u1", "hades-ii", "desejo", 6000);
    await price("hades-ii", "2026-12-20", "steam", 5990);
    await targetAlerts(db, "2026-12-20");
    await price("hades-ii", "2026-12-21", "steam", 8990);
    expect(await targetAlerts(db, "2026-12-21")).toBe(0);
    await price("hades-ii", "2026-12-22", "steam", 5990);
    expect(await targetAlerts(db, "2026-12-22")).toBe(1);
    expect(await notices("u1")).toHaveLength(2);
  });

  it("dia sem preço gravado não mexe no estado", async () => {
    await addItem("u1", "hades-ii", "desejo", 6000);
    await price("hades-ii", "2026-12-20", "steam", 5990);
    await targetAlerts(db, "2026-12-20");
    expect(await targetAlerts(db, "2026-12-21")).toBe(0);
    await price("hades-ii", "2026-12-22", "steam", 5990);
    expect(await targetAlerts(db, "2026-12-22")).toBe(0);
    expect(await notices("u1")).toHaveLength(1);
  });

  it("ignora itens sem alvo ou fora da lista de desejos", async () => {
    await addItem("u1", "a", "desejo", null);
    await addItem("u1", "b", "quero", 6000);
    await price("a", "2026-12-23", "steam", 100);
    await price("b", "2026-12-23", "steam", 100);
    expect(await targetAlerts(db, "2026-12-23")).toBe(0);
  });
});

describe("lançamentos", () => {
  const launch = (slug: string, name: string, iso: string): ReleasedGame => ({ slug, name, coverUrl: `https://img/${slug}.jpg`, timestamp: Date.parse(iso) / 1000 });

  it("avisa quem segue e quem tem no Quero jogar (comprado ou não), sem repetir", async () => {
    db = await testDb(["u1", "u2", "u3", "u4"]);
    await follow(db, "u1", { slug: "silk", name: "Silk", coverUrl: null });
    await follow(db, "u2", { slug: "silk", name: "Silk", coverUrl: null });
    await addItem("u2", "silk", "desejo", null);
    await addItem("u3", "silk", "desejo", null);
    await addItem("u4", "silk", "quero", null);
    await addItem("u3", "outro", "jogando", null);
    const released = vi.fn(async () => [launch("silk", "Silk", "2026-12-23T03:00:00Z")]);
    expect(await releaseAlerts(db, released, "2026-12-23")).toBe(4);
    expect(released).toHaveBeenCalledTimes(1);
    const [slugs, from, to] = released.mock.calls[0] as unknown as [string[], number, number];
    expect(slugs.sort()).toEqual(["silk"]);
    expect(new Date(from * 1000).toISOString()).toBe("2026-12-21T03:00:00.000Z");
    expect(new Date(to * 1000).toISOString()).toBe("2026-12-24T02:59:59.000Z");
    for (const u of ["u1", "u2", "u3", "u4"]) {
      expect(await notices(u)).toEqual([expect.objectContaining({ kind: "lancamento", text: "Silk foi lançado hoje", href: "/jogo/silk" })]);
    }
    expect(await releaseAlerts(db, released, "2026-12-24")).toBe(0);
  });

  it("diz há quantos dias saiu quando a tarefa atrasou", async () => {
    await follow(db, "u1", { slug: "silk", name: "Silk", coverUrl: null });
    await releaseAlerts(db, async () => [launch("silk", "Silk", "2026-12-21T15:00:00Z")], "2026-12-23");
    expect((await notices("u1"))[0].text).toBe("Silk foi lançado há 2 dias");
  });

  it("sem ninguém para avisar não consulta o catálogo", async () => {
    const released = vi.fn(async () => []);
    expect(await releaseAlerts(db, released, "2026-12-23")).toBe(0);
    expect(released).not.toHaveBeenCalled();
  });
});
