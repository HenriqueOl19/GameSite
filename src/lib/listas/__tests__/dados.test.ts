import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import {
  adminDeleteList, browseLists, countUserLists, createList, deleteList, getList, likedLists, listHiddenLists,
  listsOfUser, listsWithGame, reportList, restoreList, setLike, updateList, type ListInput,
} from "../dados";

let db: Db;
let pg: PGlite;
const g = (id: number, slug: string) => ({ id, slug, name: slug.toUpperCase(), coverUrl: `https://images.igdb.com/${slug}.jpg`, year: 2020, rating: 80, genres: ["Ação"], platformFamilies: ["pc" as const] });
const input = (over: Partial<ListInput> = {}): ListInput => ({
  title: "Metroidvanias curtos",
  description: "Para começar no gênero.",
  numbered: false,
  isPublic: true,
  items: [{ game: g(1, "hollow-knight"), note: "O clássico." }, { game: g(2, "celeste"), note: "" }, { game: g(3, "tunic"), note: "" }],
  ...over,
});

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(`create table "user" (id text primary key, name text not null default '', image text);`);
  await pg.exec(readFileSync("scripts/conta.sql", "utf8"));
  await pg.exec(`insert into "user" (id, name) values ('ana12345x', 'Ana Souza'), ('bia12345x', 'Bia Lima'), ('caio1234x', 'Caio'), ('davi1234x', 'Davi');`);
  db = { query: (text: string, params?: unknown[]) => pg.query(text, params) } as unknown as Db;
});

describe("listas da comunidade", () => {
  it("cria e lê a lista com os jogos na ordem, autor e capas", async () => {
    const id = await createList(db, "ana12345x", input());
    const l = await getList(db, id, null);
    expect(l).toMatchObject({ id, slug: "metroidvanias-curtos", title: "Metroidvanias curtos", author: "Ana S.", authorHandle: "ana-s-ana12345", gameCount: 3, likes: 0, mine: false, numbered: false });
    expect(l!.items.map((i) => i.game.slug)).toEqual(["hollow-knight", "celeste", "tunic"]);
    expect(l!.items[0].note).toBe("O clássico.");
    expect(l!.covers).toHaveLength(3);
  });

  it("editar troca título, jogos e ordem; só o dono edita e exclui", async () => {
    const id = await createList(db, "ana12345x", input());
    expect(await updateList(db, "bia12345x", id, input({ title: "Outro título" }))).toBe(false);
    expect(await updateList(db, "ana12345x", id, input({ title: "Top metroidvanias", numbered: true, items: [{ game: g(3, "tunic"), note: "1º" }, { game: g(1, "hollow-knight"), note: "" }] }))).toBe(true);
    const l = await getList(db, id, "ana12345x");
    expect(l).toMatchObject({ title: "Top metroidvanias", numbered: true, gameCount: 2, mine: true });
    expect(l!.items.map((i) => i.game.slug)).toEqual(["tunic", "hollow-knight"]);
    expect(await deleteList(db, "bia12345x", id)).toBe(false);
    expect(await deleteList(db, "ana12345x", id)).toBe(true);
    expect(await getList(db, id, "ana12345x")).toBeNull();
  });

  it("lista Só eu aparece só para o dono", async () => {
    const id = await createList(db, "ana12345x", input({ isPublic: false }));
    expect(await getList(db, id, null)).toBeNull();
    expect(await getList(db, id, "bia12345x")).toBeNull();
    expect(await getList(db, id, "ana12345x")).not.toBeNull();
    expect((await browseLists(db, { tab: "novas", page: 1 })).lists).toHaveLength(0);
    expect(await listsWithGame(db, "celeste")).toHaveLength(0);
  });

  it("curtir conta uma vez por pessoa, não vale na própria lista, e ordena Em alta", async () => {
    const a = await createList(db, "ana12345x", input());
    const b = await createList(db, "bia12345x", input({ title: "Jogos co-op no sofá" }));
    expect(await setLike(db, "ana12345x", a, true)).toBe("own");
    expect(await setLike(db, "bia12345x", a, true)).toEqual({ likes: 1, liked: true });
    expect(await setLike(db, "bia12345x", a, true)).toEqual({ likes: 1, liked: true });
    await setLike(db, "caio1234x", a, true);
    await setLike(db, "caio1234x", b, true);
    expect(await setLike(db, "caio1234x", b, false)).toEqual({ likes: 0, liked: false });
    expect((await getList(db, a, "bia12345x"))!.likedByMe).toBe(true);
    const alta = await browseLists(db, { tab: "alta", page: 1 });
    expect(alta.lists.map((l) => l.id)).toEqual([a, b]);
    expect((await browseLists(db, { tab: "novas", page: 1 })).lists.map((l) => l.id)).toEqual([b, a]);
    expect((await likedLists(db, "caio1234x")).map((l) => l.id)).toEqual([a]);
  });

  it("listas com o jogo, do usuário e contagem", async () => {
    const a = await createList(db, "ana12345x", input());
    await createList(db, "ana12345x", input({ title: "Sem celeste aqui", items: [{ game: g(1, "hollow-knight"), note: "" }, { game: g(3, "tunic"), note: "" }] }));
    const priv = await createList(db, "ana12345x", input({ title: "Rascunho", isPublic: false }));
    expect((await listsWithGame(db, "celeste")).map((l) => l.id)).toEqual([a]);
    expect(await countUserLists(db, "ana12345x")).toBe(3);
    expect((await listsOfUser(db, "ana12345x", null)).map((l) => l.id)).not.toContain(priv);
    expect((await listsOfUser(db, "ana12345x", "ana12345x")).map((l) => l.id)).toContain(priv);
  });

  it("3 denúncias escondem; admin restaura ou apaga", async () => {
    const id = await createList(db, "ana12345x", input());
    expect(await reportList(db, "ana12345x", id)).toBe("own");
    for (const u of ["bia12345x", "caio1234x", "davi1234x"]) await reportList(db, u, id);
    expect(await getList(db, id, null)).toBeNull();
    expect((await getList(db, id, "ana12345x"))!.hidden).toBe(true);
    const hidden = await listHiddenLists(db);
    expect(hidden).toEqual([expect.objectContaining({ id, title: "Metroidvanias curtos", reports: 3 })]);
    await restoreList(db, id);
    expect(await getList(db, id, null)).not.toBeNull();
    expect(await listHiddenLists(db)).toEqual([]);
    await adminDeleteList(db, id);
    expect(await getList(db, id, "ana12345x")).toBeNull();
  });

  it("excluir a conta apaga as listas", async () => {
    const id = await createList(db, "ana12345x", input());
    await pg.exec(`delete from "user" where id = 'ana12345x'`);
    expect(await getList(db, id, null)).toBeNull();
  });
});
