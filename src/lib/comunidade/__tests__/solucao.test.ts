import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { createReply, createTopic, deleteReply, getTopic, listReplies, listTopics, report, setSolution } from "@/lib/forum/dados";
import { testDb } from "./setup";

let db: Db;
const topic = (userId = "u1") =>
  createTopic(db, userId, { slug: "hades", gameName: "Hades", tag: "dicas", title: "Como passar do chefe", body: "Alguém tem dica para o chefe final?", spoiler: false });
async function reply(topicId: number, userId = "u2") {
  const r = await createReply(db, userId, topicId, { body: "Use o escudo no segundo ataque.", spoiler: false });
  if (typeof r === "string") throw new Error(r);
  return r;
}

beforeEach(async () => {
  db = await testDb();
});

describe("resposta que resolveu", () => {
  it("o autor marca, troca e desmarca", async () => {
    const t = await topic();
    const a = await reply(t.id);
    const b = await reply(t.id, "u3");
    expect(await setSolution(db, "u1", t.id, a.id)).toBe("ok");
    expect((await getTopic(db, t.id, null))!.solutionId).toBe(a.id);
    expect((await listTopics(db, "hades", null)).topics[0].solved).toBe(true);
    expect((await listReplies(db, t.id, null)).replies.map((r) => r.solution)).toEqual([true, false]);
    expect(await setSolution(db, "u1", t.id, b.id)).toBe("ok");
    expect((await getTopic(db, t.id, null))!.solutionId).toBe(b.id);
    expect(await setSolution(db, "u1", t.id, null)).toBe("ok");
    expect((await getTopic(db, t.id, null))!.solutionId).toBeNull();
    expect((await listTopics(db, "hades", null)).topics[0].solved).toBe(false);
  });

  it("o autor pode marcar a própria resposta", async () => {
    const t = await topic();
    const mine = await reply(t.id, "u1");
    expect(await setSolution(db, "u1", t.id, mine.id)).toBe("ok");
  });

  it("outra pessoa não marca; resposta de outro tópico ou inexistente não vale", async () => {
    const t = await topic();
    const other = await topic("u4");
    const a = await reply(t.id);
    const foreign = await reply(other.id);
    expect(await setSolution(db, "u2", t.id, a.id)).toBe("forbidden");
    expect(await setSolution(db, "u1", t.id, foreign.id)).toBe("missing");
    expect(await setSolution(db, "u1", t.id, 9999)).toBe("missing");
    expect(await setSolution(db, "u1", 9999, a.id)).toBe("missing");
  });

  it("resposta escondida ou apagada deixa de resolver", async () => {
    const t = await topic();
    const a = await reply(t.id);
    await setSolution(db, "u1", t.id, a.id);
    for (const u of ["u3", "u4", "u5"]) await report(db, u, "reply", a.id);
    expect((await getTopic(db, t.id, null))!.solutionId).toBeNull();
    expect((await listTopics(db, "hades", null)).topics[0].solved).toBe(false);

    const b = await reply(t.id, "u6");
    await setSolution(db, "u1", t.id, b.id);
    await deleteReply(db, "u6", b.id);
    expect((await getTopic(db, t.id, null))!.solutionId).toBeNull();
  });

  it("tópicos trazem o handle do autor", async () => {
    await topic();
    expect((await listTopics(db, "hades", null)).topics[0].authorHandle).toBe("pessoa-n-u1");
  });
});
