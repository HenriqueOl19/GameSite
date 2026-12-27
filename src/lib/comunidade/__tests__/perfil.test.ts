import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { reportReview, upsertReview } from "@/lib/avaliacoes/dados";
import { createReply, createTopic, deleteTopic, setSolution } from "@/lib/forum/dados";
import { getProfile, getShowList, setShowList } from "../perfil";
import { testDb } from "./setup";
import { setGoalDb, setShowGoal } from "@/lib/metas/dados";

let db: Db;
const BODY = "Jogo muito bom, recomendo para todo mundo.";
const game = (slug: string) => JSON.stringify({ id: 1, slug, name: slug.toUpperCase(), coverUrl: `https://img/${slug}.jpg`, year: 2020, rating: 80, genres: [], platformFamilies: [] });
const item = (slug: string, status: string) =>
  db.query(`insert into list_items (user_id, slug, status, added_at, game) values ('u1', $1, $2, 1, $3)`, [slug, status, game(slug)]);
const topic = (userId: string, title = "Como passar do chefe") =>
  createTopic(db, userId, { slug: "hades", gameName: "Hades", tag: "dicas", title, body: "Alguém tem dica para o chefe final?", spoiler: false });

beforeEach(async () => {
  db = await testDb();
});

describe("perfil público", () => {
  it("código inexistente: null", async () => {
    expect(await getProfile(db, "zzzz")).toBeNull();
  });

  it("cabeçalho, avaliações e tópicos visíveis; lista desligada por padrão", async () => {
    await upsertReview(db, "u1", { slug: "hades", gameName: "Hades", stars: 5, body: BODY });
    const hidden = await upsertReview(db, "u1", { slug: "celeste", gameName: "Celeste", stars: 2, body: BODY });
    for (const u of ["u2", "u3", "u4"]) await reportReview(db, u, hidden.id);
    await topic("u1", "Tópico que fica");
    const gone = await topic("u1", "Tópico apagado");
    await deleteTopic(db, "u1", gone.id);
    await item("hades", "zerei");

    const p = await getProfile(db, "u1");
    expect(p).toMatchObject({ handle: "pessoa-n-u1", name: "Pessoa N.", image: null, memberSince: Date.parse("2026-12-01T12:00:00Z"), list: null });
    expect(p!.reviews.map((r) => r.gameName)).toEqual(["Hades"]);
    expect(p!.reviews[0]).toMatchObject({ slug: "hades", stars: 5, body: BODY, helpful: 0 });
    expect(p!.topics.map((t) => t.title)).toEqual(["Tópico que fica"]);
    expect(p!.topics[0]).toMatchObject({ slug: "hades", gameName: "Hades", tag: "dicas", replies: 0, solved: false });
  });

  it("com a lista ligada: contagens e jogos zerados", async () => {
    await item("hades", "zerei");
    await item("celeste", "zerei");
    await item("elden-ring", "jogando");
    await item("gta", "desejo");
    expect(await getShowList(db, "u1")).toBe(false);
    await setShowList(db, "u1", true);
    expect(await getShowList(db, "u1")).toBe(true);
    const p = await getProfile(db, "u1");
    expect(p!.list!.counts).toEqual({ zerei: 2, jogando: 1, pausado: 0, desejo: 1, quero: 0 });
    expect(p!.list!.finished.map((g) => g.slug).sort()).toEqual(["celeste", "hades"]);
    expect(p!.list!.finished[0]).toHaveProperty("coverUrl");
    await setShowList(db, "u1", false);
    expect((await getProfile(db, "u1"))!.list).toBeNull();
  });

  it("tópico com solução aparece como resolvido", async () => {
    const t = await topic("u1");
    const r = await createReply(db, "u2", t.id, { body: "Use o escudo no segundo ataque.", spoiler: false });
    if (typeof r === "string") throw new Error(r);
    await setSolution(db, "u1", t.id, r.id);
    expect((await getProfile(db, "u1"))!.topics[0].solved).toBe(true);
  });

  it("busca pelo código ignorando maiúsculas do id", async () => {
    await db.query(`insert into "user" (id, name) values ('AbCdEfGh123', 'Maria Clara')`);
    expect((await getProfile(db, "abcdefgh"))!.handle).toBe("maria-c-abcdefgh");
  });
});

describe("perfil: números, respostas e gêneros", () => {
  it("conta avaliações, média, tópicos, respostas, votos recebidos e soluções dadas a outros", async () => {
    await item("hades", "zerei");
    const r = await upsertReview(db, "u1", { slug: "hades", gameName: "Hades", stars: 4, body: BODY });
    await upsertReview(db, "u1", { slug: "celeste", gameName: "Celeste", stars: 5, body: BODY });
    const { setHelpful } = await import("../util");
    await setHelpful(db, "u2", "review", r.id, true);
    const t = await topic("u2", "Dúvida de outra pessoa");
    const rep = await createReply(db, "u1", t.id, { body: "Use o escudo no segundo ataque.", spoiler: true });
    if (typeof rep === "string") throw new Error(rep);
    await setHelpful(db, "u3", "reply", rep.id, true);
    await setSolution(db, "u2", t.id, rep.id);
    await topic("u1", "Meu tópico");

    const p = (await getProfile(db, "u1"))!;
    expect(p.stats).toEqual({ reviews: 2, averageStars: 4.5, topics: 1, replies: 1, helpfulReceived: 2, solutions: 1 });
    expect(p.reviews.find((x) => x.slug === "hades")!.coverUrl).toBe("https://img/hades.jpg");
    expect(p.reviews.find((x) => x.slug === "celeste")!.coverUrl).toBeNull();
    expect(p.replies).toHaveLength(1);
    expect(p.replies[0]).toMatchObject({ topicId: t.id, slug: "hades", gameName: "Hades", topicTitle: "Dúvida de outra pessoa", spoiler: true, helpful: 1, solution: true });
  });

  it("jogando agora: até 4, do mais recente para o mais antigo, só com a lista ligada", async () => {
    for (const [i, slug] of ["a1", "b2", "c3", "d4", "e5"].entries()) {
      await item(slug, "jogando");
      await db.query(`update list_items set updated_at = now() - make_interval(days => $1) where slug = $2`, [10 - i, slug]);
    }
    await item("hades", "zerei");
    expect((await getProfile(db, "u1"))!.list).toBeNull();
    await setShowList(db, "u1", true);
    const playing = (await getProfile(db, "u1"))!.list!.playing;
    expect(playing.map((g) => g.slug)).toEqual(["e5", "d4", "c3", "b2"]);
    expect(playing[0]).toEqual({ slug: "e5", name: "E5", coverUrl: "https://img/e5.jpg" });
  });

  it("gêneros favoritos (até 3) só com a lista ligada", async () => {
    const g = (slug: string, genres: string[]) =>
      db.query(`insert into list_items (user_id, slug, status, added_at, game) values ('u1', $1, 'zerei', 1, $2)`, [slug, JSON.stringify({ name: slug, coverUrl: null, genres })]);
    await g("a", ["RPG", "Ação"]);
    await g("b", ["RPG"]);
    await g("c", ["Ação", "Plataforma"]);
    await g("d", ["RPG", "Indie"]);
    expect((await getProfile(db, "u1"))!.list).toBeNull();
    await setShowList(db, "u1", true);
    expect((await getProfile(db, "u1"))!.list!.genres).toEqual([
      { name: "RPG", count: 3 },
      { name: "Ação", count: 2 },
      { name: "Indie", count: 1 },
    ]);
  });
  it("selos de jogo só com a lista ligada; só os conquistados", async () => {
    const now = Date.now();
    for (const [slug, year] of [["a", 1995], ["b", 2020]] as const) {
      await db.query(
        `insert into list_items (user_id, slug, status, added_at, finished_at, game) values ('u1', $1, 'zerei', $2, $2, $3)`,
        [slug, now, JSON.stringify({ id: slug.charCodeAt(0), slug, name: slug, coverUrl: null, year, rating: 80, genres: ["RPG"], platformFamilies: ["pc"] })],
      );
    }
    expect((await getProfile(db, "u1"))!.gameBadges).toBeNull();
    await setShowList(db, "u1", true);
    const ids = (await getProfile(db, "u1"))!.gameBadges!.map((b) => b.id);
    expect(ids).toEqual(expect.arrayContaining(["zerou-1", "arqueologo"]));
    expect(ids).not.toContain("zerou-10");
    expect(ids).not.toContain("membro-clube");
    await db.query(`insert into club_months (month, slug, game) values ($1, 'a', '{}')`, [new Date(now - 3 * 3600_000).toISOString().slice(0, 7)]);
    expect((await getProfile(db, "u1"))!.gameBadges!.map((b) => b.id)).toContain("membro-clube");
  });

  it("meta do ano só quando a pessoa liga, com os zerados do ano", async () => {
    const year = new Date().getFullYear();
    await db.query(`insert into list_items (user_id, slug, status, added_at, finished_at, game) values ('u1', 'x', 'zerei', $1, $1, $2)`, [Date.now(), game("x")]);
    await db.query(`insert into list_items (user_id, slug, status, added_at, finished_at, game) values ('u1', 'y', 'zerei', 1, $1, $2)`, [Date.UTC(year - 1, 5, 1), game("y")]);
    await setGoalDb(db, "u1", year, 24);
    expect((await getProfile(db, "u1"))!.goal).toBeNull();
    await setShowGoal(db, "u1", true);
    expect((await getProfile(db, "u1"))!.goal).toEqual({ year, target: 24, done: 1 });
  });
});
