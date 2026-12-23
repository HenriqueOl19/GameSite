import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { listReviews, reportReview, upsertReview } from "@/lib/avaliacoes/dados";
import { createReply, createTopic, listReplies } from "@/lib/forum/dados";
import { setHelpful } from "../util";
import { testDb } from "./setup";

let db: Db;
const BODY = "Jogo muito bom, recomendo para todo mundo.";
const review = (userId: string) => upsertReview(db, userId, { slug: "hades", gameName: "Hades", stars: 4, body: BODY });

beforeEach(async () => {
  db = await testDb();
});

describe("votos Útil", () => {
  it("vota, conta, e desfaz", async () => {
    const r = await review("u1");
    expect(await setHelpful(db, "u2", "review", r.id, true)).toEqual({ count: 1, voted: true });
    expect(await setHelpful(db, "u3", "review", r.id, true)).toEqual({ count: 2, voted: true });
    expect(await setHelpful(db, "u2", "review", r.id, false)).toEqual({ count: 1, voted: false });
  });

  it("votar duas vezes conta uma", async () => {
    const r = await review("u1");
    await setHelpful(db, "u2", "review", r.id, true);
    expect(await setHelpful(db, "u2", "review", r.id, true)).toEqual({ count: 1, voted: true });
  });

  it("não vota no próprio texto nem em item inexistente ou escondido", async () => {
    const r = await review("u1");
    expect(await setHelpful(db, "u1", "review", r.id, true)).toBe("own");
    expect(await setHelpful(db, "u2", "review", 9999, true)).toBe("missing");
    for (const u of ["u3", "u4", "u5"]) await reportReview(db, u, r.id);
    expect(await setHelpful(db, "u2", "review", r.id, true)).toBe("missing");
  });

  it("avaliações trazem a contagem e o meu voto, e as mais úteis vêm primeiro", async () => {
    const a = await review("u1");
    const b = await review("u2");
    await setHelpful(db, "u3", "review", a.id, true);
    const list = await listReviews(db, "hades", "u3");
    expect(list.reviews.map((r) => r.id)).toEqual([a.id, b.id]);
    expect(list.reviews[0]).toMatchObject({ helpful: 1, votedByMe: true, authorHandle: "pessoa-n-u1" });
    expect(list.reviews[1]).toMatchObject({ helpful: 0, votedByMe: false });
  });

  it("respostas do fórum também recebem votos", async () => {
    const t = await createTopic(db, "u1", { slug: "hades", gameName: "Hades", tag: "dicas", title: "Como passar do chefe", body: "Alguém tem dica para o chefe final?", spoiler: false });
    const rep = await createReply(db, "u2", t.id, { body: "Use o escudo no segundo ataque.", spoiler: false });
    if (typeof rep === "string") throw new Error(rep);
    expect(await setHelpful(db, "u3", "reply", rep.id, true)).toEqual({ count: 1, voted: true });
    expect(await setHelpful(db, "u2", "reply", rep.id, true)).toBe("own");
    const { replies } = await listReplies(db, t.id, "u3");
    expect(replies[0]).toMatchObject({ helpful: 1, votedByMe: true, authorHandle: "pessoa-n-u2", solution: false });
  });
});
