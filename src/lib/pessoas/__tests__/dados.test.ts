import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { testDb } from "@/lib/comunidade/__tests__/setup";
import { follow, followState, getFeed, getFollowing, unfollow, MAX_FOLLOWING, FEED_DAYS } from "../dados";

let db: Db;
const NOW = Date.UTC(2026, 11, 24, 12);
const DAY = 86_400_000;
const game = (slug: string) => JSON.stringify({ id: 1, slug, name: slug.toUpperCase(), coverUrl: `https://img/${slug}.jpg`, year: 2020, rating: 80, genres: [], platformFamilies: [] });
const finished = (user: string, slug: string, at: number) =>
  db.query(`insert into list_items (user_id, slug, status, added_at, game, finished_at) values ($1, $2, 'zerei', 1, $3, $4)`, [user, slug, game(slug), at]);
const showList = (user: string) => db.query(`insert into profile_settings (user_id, show_list) values ($1, true)`, [user]);
const iso = (ms: number) => new Date(ms).toISOString();

beforeEach(async () => {
  db = await testDb();
});

describe("seguir", () => {
  it("segue pelo código do perfil, conta seguidores e avisa quem foi seguido uma vez só", async () => {
    expect(await follow(db, "u1", "u2")).toBe("ok");
    expect(await follow(db, "u1", "u2")).toBe("ok");
    expect(await follow(db, "u3", "u2")).toBe("ok");
    expect(await followState(db, "u1", "u2")).toEqual({ followers: 2, following: true });
    expect(await followState(db, null, "u2")).toEqual({ followers: 2, following: false });
    const avisos = await db.query<{ text: string; href: string; kind: string }>(`select kind, text, href from notifications where user_id = 'u2' order by id`);
    expect(avisos.rows).toHaveLength(2);
    expect(avisos.rows[0]).toMatchObject({ kind: "seguidor", text: "Pessoa N. começou a seguir você", href: "/u/pessoa-n-u1" });
  });

  it("não segue a si mesmo nem perfil que não existe", async () => {
    expect(await follow(db, "u1", "u1")).toBe("self");
    expect(await follow(db, "u1", "zzzz")).toBe("missing");
    expect(await followState(db, "u1", "zzzz")).toBeNull();
  });

  it("deixa de seguir", async () => {
    await follow(db, "u1", "u2");
    await unfollow(db, "u1", "u2");
    expect(await followState(db, "u1", "u2")).toEqual({ followers: 0, following: false });
  });

  it("tem um limite de pessoas seguidas", async () => {
    const extra = Array.from({ length: MAX_FOLLOWING }, (_, i) => `('x${i}', 'Extra ${i}')`).join(",");
    await db.query(`insert into "user" (id, name) values ${extra}`);
    await db.query(`insert into user_follows (follower_id, followee_id) select 'u1', id from "user" where id like 'x%'`);
    expect(await follow(db, "u1", "u2")).toBe("limit");
  });

  it("lista quem a pessoa segue, do mais recente para o mais antigo", async () => {
    await follow(db, "u1", "u2");
    await db.query(`update user_follows set created_at = now() - interval '1 day'`);
    await follow(db, "u1", "u3");
    expect((await getFollowing(db, "u1")).map((p) => p.handle)).toEqual(["pessoa-n-u3", "pessoa-n-u2"]);
  });
});

describe("atividade de quem você segue", () => {
  it("junta zerados (só de quem mostra a lista), avaliações, listas e tópicos, do mais novo para o mais velho", async () => {
    await follow(db, "u1", "u2");
    await follow(db, "u1", "u3");
    await showList("u2");
    await finished("u2", "hades", NOW - 1 * DAY);
    await finished("u3", "celeste", NOW - 1 * DAY); // u3 esconde a lista
    await db.query(`insert into reviews (user_id, slug, game_name, stars, body, created_at) values ('u3', 'soma', 'SOMA', 5, 'Muito bom mesmo, recomendo demais.', $1)`, [iso(NOW - 2 * DAY)]);
    await db.query(`insert into community_lists (user_id, title, created_at) values ('u2', 'Co-op no sofá', $1)`, [iso(NOW - 3 * DAY)]);
    await db.query(`insert into community_lists (user_id, title, is_public, created_at) values ('u2', 'Secreta', false, $1)`, [iso(NOW - 3 * DAY)]);
    await db.query(`insert into forum_topics (slug, game_name, user_id, tag, title, body, created_at) values ('hades', 'Hades', 'u3', 'dicas', 'Chefe final', 'Alguma dica?', $1)`, [iso(NOW - 4 * DAY)]);
    await finished("u4", "bastion", NOW - DAY); // não seguida
    const feed = await getFeed(db, "u1", NOW);
    expect(feed.map((f) => [f.kind, f.who.handle, f.title])).toEqual([
      ["zerou", "pessoa-n-u2", "HADES"],
      ["avaliou", "pessoa-n-u3", "SOMA"],
      ["lista", "pessoa-n-u2", "Co-op no sofá"],
      ["topico", "pessoa-n-u3", "Chefe final"],
    ]);
    expect(feed[0]).toMatchObject({ href: "/jogo/hades", coverUrl: "https://img/hades.jpg", at: NOW - DAY });
    expect(feed[1]).toMatchObject({ stars: 5, href: "/jogo/soma" });
    expect(feed[2].href).toMatch(/^\/listas\/\d+$/);
    expect(feed[3]).toMatchObject({ href: expect.stringMatching(/^\/jogo\/hades\/forum\/\d+$/), gameName: "Hades" });
  });

  it("deixa de fora o que passou de 30 dias e o que ficou escondido", async () => {
    await follow(db, "u1", "u2");
    await showList("u2");
    await finished("u2", "hades", NOW - (FEED_DAYS + 1) * DAY);
    await db.query(`insert into reviews (user_id, slug, game_name, stars, body, status, created_at) values ('u2', 'soma', 'SOMA', 5, 'Muito bom mesmo, recomendo demais.', 'hidden', $1)`, [iso(NOW - DAY)]);
    expect(await getFeed(db, "u1", NOW)).toEqual([]);
  });
});
