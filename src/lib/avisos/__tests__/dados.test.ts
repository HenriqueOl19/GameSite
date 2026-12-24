import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { listNotices, markRead, notify, notifyMany, pruneNotices, type NoticeInput } from "../dados";
import { testDb } from "./helpers";

let db: Db;
beforeEach(async () => {
  db = await testDb();
});

const n = (key: string, text = `Aviso ${key}`): NoticeInput => ({ kind: "resposta", key, text, href: "/jogo/x" });

describe("avisos", () => {
  it("não repete um aviso com a mesma chave", async () => {
    await notify(db, "u1", n("resposta:1"));
    await notify(db, "u1", n("resposta:1", "outro texto"));
    const { items, unread } = await listNotices(db, "u1", 20);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ kind: "resposta", text: "Aviso resposta:1", href: "/jogo/x", image: null, read: false });
    expect(unread).toBe(1);
  });

  it("lista do mais novo para o mais antigo e respeita o limite", async () => {
    for (let i = 1; i <= 3; i++) await notify(db, "u1", n(`k${i}`));
    const { items, unread } = await listNotices(db, "u1", 2);
    expect(items.map((i) => i.text)).toEqual(["Aviso k3", "Aviso k2"]);
    expect(unread).toBe(3);
  });

  it("marca um ou todos como lidos, só da própria pessoa", async () => {
    await notify(db, "u1", n("a"));
    await notify(db, "u1", n("b"));
    await notify(db, "u2", n("a"));
    const { items } = await listNotices(db, "u1", 20);
    await markRead(db, "u2", items[0].id);
    expect((await listNotices(db, "u1", 20)).unread).toBe(2);
    await markRead(db, "u1", items[0].id);
    expect((await listNotices(db, "u1", 20)).unread).toBe(1);
    await markRead(db, "u1");
    expect((await listNotices(db, "u1", 20)).unread).toBe(0);
    expect((await listNotices(db, "u2", 20)).unread).toBe(1);
  });

  it("avisa várias pessoas de uma vez, sem repetir", async () => {
    await notifyMany(db, ["u1", "u2", "u2"], n("topico:9"));
    await notifyMany(db, ["u1"], n("topico:9"));
    await notifyMany(db, [], n("topico:9"));
    expect((await listNotices(db, "u1", 20)).items).toHaveLength(1);
    expect((await listNotices(db, "u2", 20)).items).toHaveLength(1);
    expect((await listNotices(db, "u3", 20)).items).toHaveLength(0);
  });

  it("apaga avisos com mais de 90 dias", async () => {
    await notify(db, "u1", n("velho"));
    await notify(db, "u1", n("novo"));
    await db.query(`update notifications set created_at = now() - interval '91 days' where dedupe_key = 'velho'`);
    expect(await pruneNotices(db)).toBe(1);
    expect((await listNotices(db, "u1", 20)).items.map((i) => i.text)).toEqual(["Aviso novo"]);
  });

  it("some com a conta", async () => {
    await notify(db, "u1", n("a"));
    await db.query(`delete from "user" where id = 'u1'`);
    const r = await db.query<{ n: number }>(`select count(*)::int as n from notifications`);
    expect(r.rows[0].n).toBe(0);
  });
});
