import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { createReply, createTopic, setSolution, type Reply, type Topic } from "@/lib/forum/dados";
import { listNotices } from "../dados";
import { onReply, onSolution, onTopic } from "../eventos";
import { follow } from "../seguir";
import { testDb } from "./helpers";

let db: Db;
let topic: Topic;
beforeEach(async () => {
  db = await testDb();
  await db.query(`update "user" set name = 'Ana Souza' where id = 'u2'`);
  topic = await createTopic(db, "u1", { slug: "hades-ii", gameName: "Hades II", tag: "dicas", title: "Chefe final", body: "Como passar do chefe final?", spoiler: false });
});
const texts = async (u: string) => (await listNotices(db, u, 20)).items.map((i) => [i.kind, i.text, i.href]);

describe("avisos do fórum", () => {
  it("avisa o autor do tópico quando alguém responde", async () => {
    const reply = (await createReply(db, "u2", topic.id, { body: "Use o arco.", spoiler: false })) as Reply;
    await onReply(db, "u2", topic.id, reply.id);
    await onReply(db, "u2", topic.id, reply.id);
    expect(await texts("u1")).toEqual([["resposta", "Ana S. respondeu ao seu tópico “Chefe final”", `/jogo/hades-ii/forum/${topic.id}#resposta-${reply.id}`]]);
    expect(await texts("u2")).toEqual([]);
  });

  it("não avisa quem responde ao próprio tópico", async () => {
    const reply = (await createReply(db, "u1", topic.id, { body: "Achei!", spoiler: false })) as Reply;
    await onReply(db, "u1", topic.id, reply.id);
    expect(await texts("u1")).toEqual([]);
  });

  it("avisa o autor da resposta marcada como solução, uma vez só", async () => {
    const reply = (await createReply(db, "u2", topic.id, { body: "Use o arco.", spoiler: false })) as Reply;
    await setSolution(db, "u1", topic.id, reply.id);
    await onSolution(db, "u1", topic.id, reply.id);
    await onSolution(db, "u1", topic.id, reply.id);
    expect(await texts("u2")).toEqual([["solucao", "Sua resposta em “Chefe final” foi marcada como a que resolveu", `/jogo/hades-ii/forum/${topic.id}#resposta-${reply.id}`]]);
  });

  it("não avisa o dono do tópico que marca a própria resposta", async () => {
    const reply = (await createReply(db, "u1", topic.id, { body: "Achei!", spoiler: false })) as Reply;
    await onSolution(db, "u1", topic.id, reply.id);
    expect(await texts("u1")).toEqual([]);
  });

  it("avisa quem segue o jogo sobre um tópico novo, menos o autor", async () => {
    for (const u of ["u1", "u2", "u3"]) await follow(db, u, { slug: "hades-ii", name: "Hades II", coverUrl: null });
    await onTopic(db, "u1", topic);
    const expected = [["topico", "Novo tópico em Hades II: “Chefe final”", `/jogo/hades-ii/forum/${topic.id}`]];
    expect(await texts("u2")).toEqual(expected);
    expect(await texts("u3")).toEqual(expected);
    expect(await texts("u1")).toEqual([]);
  });

  it("não quebra se o banco falhar", async () => {
    const broken = { query: async () => { throw new Error("fora do ar"); } } as unknown as Db;
    await expect(onReply(broken, "u2", 1, 1)).resolves.toBeUndefined();
    await expect(onSolution(broken, "u1", 1, 1)).resolves.toBeUndefined();
    await expect(onTopic(broken, "u1", topic)).resolves.toBeUndefined();
  });
});
