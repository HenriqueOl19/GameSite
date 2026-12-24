import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import {
  adminDeleteForum,
  createReply,
  createTopic,
  deleteReply,
  deleteTopic,
  getTopic,
  listHiddenForum,
  listReplies,
  listTopics,
  report,
  restoreForum,
  updateReply,
  updateTopic,
} from "../dados";

let db: Db;
let pg: PGlite;
const topic = (over: Record<string, unknown> = {}) => ({ slug: "hades", gameName: "Hades", tag: "dicas" as const, title: "Como passar do chefe", body: "Alguém tem dica para o chefe final?", spoiler: false, ...over });
const reply = (body = "Use o escudo no segundo ataque.", spoiler = false) => ({ body, spoiler });
const wait = () => new Promise((r) => setTimeout(r, 5));

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(`create table "user" (id text primary key, name text not null default '', image text);`);
  await pg.exec(readFileSync("scripts/conta.sql", "utf8"));
  const users = Array.from({ length: 6 }, (_, i) => `('u${i + 1}', 'Pessoa Numero${i + 1}', null)`).join(",");
  await pg.exec(`insert into "user" (id, name, image) values ${users};`);
  db = pg as unknown as Db;
});

describe("tópicos", () => {
  it("cria, lista por atividade e filtra por etiqueta", async () => {
    const a = await createTopic(db, "u1", topic({ title: "Tópico A" }));
    await wait();
    const b = await createTopic(db, "u2", topic({ title: "Tópico B", tag: "bugs" }));
    expect(a).toMatchObject({ title: "Tópico A", author: "Pessoa N.", mine: true, replies: 0, deleted: false, hidden: false, edited: false });
    expect((await listTopics(db, "hades", null)).topics.map((t) => t.title)).toEqual(["Tópico B", "Tópico A"]);
    await wait();
    await createReply(db, "u3", a.id, reply());
    const list = await listTopics(db, "hades", null);
    expect(list.topics.map((t) => t.title)).toEqual(["Tópico A", "Tópico B"]);
    expect(list.topics[0].replies).toBe(1);
    expect((await listTopics(db, "hades", null, { tag: "bugs" })).topics.map((t) => t.id)).toEqual([b.id]);
    expect((await listTopics(db, "celeste", null)).topics).toEqual([]);
  });

  it("páginas de 20", async () => {
    for (let i = 0; i < 22; i++) await createTopic(db, "u1", topic({ title: `Tópico ${i}` }));
    const p1 = await listTopics(db, "hades", null);
    expect(p1.topics).toHaveLength(20);
    expect(p1.hasMore).toBe(true);
    const p2 = await listTopics(db, "hades", null, { offset: 20 });
    expect(p2.topics).toHaveLength(2);
    expect(p2.hasMore).toBe(false);
    expect((await listTopics(db, "hades", null, { limit: 3 })).topics).toHaveLength(3);
  });

  it("editar só o próprio, marca editado", async () => {
    const t = await createTopic(db, "u1", topic());
    expect(await updateTopic(db, "u2", t.id, topic({ title: "Invasão" }))).toBeNull();
    const e = await updateTopic(db, "u1", t.id, topic({ title: "Novo título", tag: "geral", spoiler: true }));
    expect(e).toMatchObject({ title: "Novo título", tag: "geral", spoiler: true, edited: true });
  });

  it("apagar: sem respostas some; com respostas vira apagado e fecha", async () => {
    const solo = await createTopic(db, "u1", topic());
    expect(await deleteTopic(db, "u2", solo.id)).toBe(false);
    expect(await deleteTopic(db, "u1", solo.id)).toBe(true);
    expect(await getTopic(db, solo.id, null)).toBeNull();

    const t = await createTopic(db, "u1", topic());
    await createReply(db, "u2", t.id, reply());
    await deleteTopic(db, "u1", t.id);
    const gone = await getTopic(db, t.id, "u1");
    expect(gone).toMatchObject({ deleted: true, title: "", body: "", author: null, mine: false, replies: 1 });
    expect((await listTopics(db, "hades", null)).topics).toEqual([expect.objectContaining({ id: t.id, deleted: true })]);
    expect(await createReply(db, "u3", t.id, reply())).toBe("closed");
    expect(await createReply(db, "u3", 99999, reply())).toBe("missing");
  });
});

describe("respostas", () => {
  it("ordem de chegada, editar, apagar e contagem", async () => {
    const t = await createTopic(db, "u1", topic());
    const r1 = await createReply(db, "u2", t.id, reply("Primeira resposta aqui."));
    await wait();
    const r2 = await createReply(db, "u3", t.id, reply("Segunda resposta aqui.", true));
    if (typeof r1 === "string" || typeof r2 === "string") throw new Error("esperava resposta");
    const { replies } = await listReplies(db, t.id, "u2");
    expect(replies.map((r) => [r.body, r.mine, r.spoiler])).toEqual([
      ["Primeira resposta aqui.", true, false],
      ["Segunda resposta aqui.", false, true],
    ]);
    expect(await updateReply(db, "u3", r1.id, reply("Invasão total aqui."))).toBeNull();
    expect(await updateReply(db, "u2", r1.id, reply("Primeira, editada."))).toMatchObject({ body: "Primeira, editada.", edited: true });
    const before = (await getTopic(db, t.id, null))!.lastActivityAt;
    expect(await deleteReply(db, "u3", r2.id)).toBe(true);
    const after = (await getTopic(db, t.id, null))!;
    expect(after.replies).toBe(1);
    expect(after.lastActivityAt).toBeLessThan(before);
  });

  it("páginas de 50", async () => {
    const t = await createTopic(db, "u1", topic());
    for (let i = 0; i < 52; i++) await createReply(db, "u2", t.id, reply(`Resposta número ${i}`));
    const p1 = await listReplies(db, t.id, null);
    expect(p1.replies).toHaveLength(50);
    expect(p1.hasMore).toBe(true);
    expect((await listReplies(db, t.id, null, 50)).replies.map((r) => r.body)).toEqual(["Resposta número 50", "Resposta número 51"]);
  });
});

describe("denúncias e admin", () => {
  it("resposta: 3 escondem, contagem ajusta, restaurar volta", async () => {
    const t = await createTopic(db, "u1", topic());
    const r = await createReply(db, "u2", t.id, reply());
    if (typeof r === "string") throw new Error();
    expect(await report(db, "u2", "reply", r.id)).toBe("own");
    expect(await report(db, "u3", "reply", 999)).toBe("missing");
    for (const u of ["u3", "u3", "u4"]) await report(db, u, "reply", r.id);
    expect((await listReplies(db, t.id, null)).replies).toHaveLength(1);
    await report(db, "u5", "reply", r.id);
    expect((await listReplies(db, t.id, null)).replies).toEqual([]);
    expect((await listReplies(db, t.id, "u2")).replies).toEqual([expect.objectContaining({ id: r.id, hidden: true })]);
    expect((await getTopic(db, t.id, null))!.replies).toBe(0);
    expect(await listHiddenForum(db)).toEqual([expect.objectContaining({ kind: "reply", id: r.id, topicId: t.id, slug: "hades", gameName: "Hades", title: "Como passar do chefe", reports: 3 })]);
    await restoreForum(db, "reply", r.id);
    expect((await getTopic(db, t.id, null))!.replies).toBe(1);
    expect(await listHiddenForum(db)).toEqual([]);
  });

  it("tópico escondido: some da lista, fechado, autor vê; outros veem só que está em revisão", async () => {
    const t = await createTopic(db, "u1", topic());
    for (const u of ["u2", "u3", "u4"]) await report(db, u, "topic", t.id);
    expect((await listTopics(db, "hades", "u2")).topics).toEqual([]);
    expect((await listTopics(db, "hades", "u1")).topics).toEqual([expect.objectContaining({ id: t.id, hidden: true })]);
    expect(await getTopic(db, t.id, "u2")).toMatchObject({ hidden: true, title: "", body: "" });
    expect(await getTopic(db, t.id, "u1")).toMatchObject({ hidden: true, title: "Como passar do chefe" });
    expect(await createReply(db, "u2", t.id, reply())).toBe("closed");
    expect(await listHiddenForum(db)).toEqual([expect.objectContaining({ kind: "topic", id: t.id, topicId: t.id, excerpt: "Alguém tem dica para o chefe final?" })]);
    await adminDeleteForum(db, "topic", t.id);
    expect(await getTopic(db, t.id, "u1")).toBeNull();
  });
});

describe("excluir a conta", () => {
  it("respostas da pessoa somem; tópicos dela viram apagados ou somem", async () => {
    const withReplies = await createTopic(db, "u1", topic({ title: "Com respostas" }));
    const lonely = await createTopic(db, "u1", topic({ title: "Sem respostas" }));
    const other = await createTopic(db, "u2", topic({ title: "De outra pessoa" }));
    await createReply(db, "u2", withReplies.id, reply("Resposta da u2 fica."));
    await createReply(db, "u1", other.id, reply("Resposta da u1 some."));
    await pg.exec(`delete from "user" where id = 'u1'`);
    expect(await getTopic(db, lonely.id, null)).toBeNull();
    expect(await getTopic(db, withReplies.id, null)).toMatchObject({ deleted: true, title: "", body: "", author: null, replies: 1 });
    expect((await listReplies(db, withReplies.id, null)).replies.map((r) => r.body)).toEqual(["Resposta da u2 fica."]);
    expect(await getTopic(db, other.id, null)).toMatchObject({ replies: 0 });
    expect((await listReplies(db, other.id, null)).replies).toEqual([]);
  });
});

describe("tópicos do clube", () => {
  it("sem autor e com a etiqueta clube: aparecem como Clube SavePoint", async () => {
    const r = await db.query<{ id: number }>(`insert into forum_topics (slug, game_name, user_id, tag, title, body) values ('hades', 'Hades', null, 'clube', 'Clube — Semana 1', 'Conte o que está achando.') returning id`);
    const t = await getTopic(db, Number(r.rows[0].id), null);
    expect(t).toMatchObject({ author: "Clube SavePoint", authorHandle: null, tag: "clube" });
  });
});
