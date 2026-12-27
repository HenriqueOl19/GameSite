import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { clearRecentDb, getDados, mergeDados, recordRecentDb, removeItemDb, saveItemDb, type Db } from "../dados";
import { parseContaItem, parseContaVisto } from "../itens";

const game = (slug: string) => ({ id: slug.length, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating: 80, genres: ["RPG"], platformFamilies: ["pc" as const] });
const item = (slug: string, status: "quero" | "jogando" | "pausado" | "desejo" | "zerei", addedAt = 1, target?: number) => ({ ...game(slug), status, addedAt, ...(target ? { target } : {}) });
const visto = (slug: string, viewedAt: number) => ({ ...game(slug), viewedAt });

let db: Db;
beforeEach(async () => {
  const pg = new PGlite();
  await pg.exec(`create table "user" (id text primary key);`);
  await pg.exec(readFileSync("scripts/conta.sql", "utf8"));
  await pg.exec(`insert into "user" (id) values ('u1'), ('u2');`);
  db = pg as unknown as Db;
});

describe("validação do que chega do navegador", () => {
  it("item da lista", () => {
    expect(parseContaItem(item("hades", "desejo", 5, 4990))).toEqual(item("hades", "desejo", 5, 4990));
    expect(parseContaItem({ ...item("hades", "quero"), status: "x" })).toBeNull();
    expect(parseContaItem({ ...item("hades", "quero"), target: -1 })).toEqual(item("hades", "quero"));
    expect(parseContaItem({ ...item("Bad Slug", "quero") })).toBeNull();
    expect(parseContaItem(null)).toBeNull();
    expect(parseContaItem(item("hades", "pausado"))).toEqual(item("hades", "pausado"));
  });
  it("data em que zerou e posição na fila", () => {
    expect(parseContaItem({ ...item("hades", "zerei"), finishedAt: 50, position: 7 })).toEqual({ ...item("hades", "zerei"), finishedAt: 50, position: 7 });
    expect(parseContaItem({ ...item("hades", "zerei"), finishedAt: -1, position: "x" })).toEqual(item("hades", "zerei"));
  });
  it("jogo visto", () => {
    expect(parseContaVisto(visto("hades", 9))).toEqual(visto("hades", 9));
    expect(parseContaVisto({ ...visto("hades", 9), viewedAt: "x" })).toBeNull();
  });
});

describe("dados da conta no banco", () => {
  it("salva, troca e remove itens da lista, só do próprio usuário", async () => {
    await saveItemDb(db, "u1", item("hades", "quero", 10));
    await saveItemDb(db, "u1", item("hades", "desejo", 10, 5000));
    await saveItemDb(db, "u2", item("celeste", "zerei"));
    expect((await getDados(db, "u1")).lista).toEqual([item("hades", "desejo", 10, 5000)]);
    await saveItemDb(db, "u1", item("hades", "pausado", 10));
    expect((await getDados(db, "u1")).lista[0].status).toBe("pausado");
    await removeItemDb(db, "u1", "hades");
    expect((await getDados(db, "u1")).lista).toEqual([]);
    expect((await getDados(db, "u2")).lista).toHaveLength(1);
  });

  it("guarda e devolve a data em que zerou e a posição na fila", async () => {
    await saveItemDb(db, "u1", { ...item("hades", "zerei", 10), finishedAt: 99 });
    await saveItemDb(db, "u1", { ...item("celeste", "quero", 20), position: 5 });
    await mergeDados(db, "u1", { lista: [{ ...item("tunic", "quero", 30), position: 8 }], vistos: [] });
    const lista = (await getDados(db, "u1")).lista;
    expect(lista.find((i) => i.slug === "hades")).toEqual({ ...item("hades", "zerei", 10), finishedAt: 99 });
    expect(lista.find((i) => i.slug === "celeste")).toEqual({ ...item("celeste", "quero", 20), position: 5 });
    expect(lista.find((i) => i.slug === "tunic")).toEqual({ ...item("tunic", "quero", 30), position: 8 });
  });

  it("horas da Steam: guarda, valida e a importação atualiza sem mudar a seção", async () => {
    expect(parseContaItem({ ...item("hades", "quero"), steamMinutes: 120 })).toEqual({ ...item("hades", "quero"), steamMinutes: 120 });
    expect(parseContaItem({ ...item("hades", "quero"), steamMinutes: -3 })).toEqual(item("hades", "quero"));
    await saveItemDb(db, "u1", { ...item("hades", "zerei", 10), steamMinutes: 60 });
    await mergeDados(db, "u1", { lista: [{ ...item("hades", "quero", 50), steamMinutes: 600 }, { ...item("tunic", "jogando", 40), steamMinutes: 5 }], vistos: [] });
    await mergeDados(db, "u1", { lista: [item("tunic", "jogando", 40)], vistos: [] });
    const lista = (await getDados(db, "u1")).lista;
    expect(lista.find((i) => i.slug === "hades")).toEqual({ ...item("hades", "zerei", 10), steamMinutes: 600 });
    expect(lista.find((i) => i.slug === "tunic")).toEqual({ ...item("tunic", "jogando", 40), steamMinutes: 5 });
  });

  it("vistos: mais recentes primeiro, sem repetir, no máximo 12", async () => {
    for (let i = 1; i <= 14; i++) await recordRecentDb(db, "u1", visto(`j${i}`, i));
    await recordRecentDb(db, "u1", visto("j3", 100));
    const { vistos } = await getDados(db, "u1");
    expect(vistos).toHaveLength(12);
    expect(vistos[0]).toEqual(visto("j3", 100));
    expect(vistos.map((v) => v.slug)).not.toContain("j1");
    expect(vistos.map((v) => v.slug)).not.toContain("j2");
    await clearRecentDb(db, "u1");
    expect((await getDados(db, "u1")).vistos).toEqual([]);
  });

  it("1º login: junta o navegador à conta (a conta vence; preço-alvo do navegador entra se a conta não tem)", async () => {
    await saveItemDb(db, "u1", item("hades", "zerei", 1));
    await saveItemDb(db, "u1", item("celeste", "desejo", 2));
    await recordRecentDb(db, "u1", visto("hades", 50));
    const out = await mergeDados(db, "u1", {
      lista: [item("hades", "quero", 9), item("celeste", "desejo", 9, 3000), item("zelda", "jogando", 7)],
      vistos: [visto("zelda", 60), visto("hades", 10)],
    });
    const bySlug = Object.fromEntries(out.lista.map((i) => [i.slug, i]));
    expect(bySlug.hades).toMatchObject({ status: "zerei", addedAt: 1 });
    expect(bySlug.celeste).toMatchObject({ status: "desejo", target: 3000 });
    expect(bySlug.zelda).toMatchObject({ status: "jogando", addedAt: 7 });
    expect(out.vistos.map((v) => [v.slug, v.viewedAt])).toEqual([["zelda", 60], ["hades", 50]]);
  });

  it("apagar o usuário apaga os jogos dele", async () => {
    await saveItemDb(db, "u1", item("hades", "quero"));
    await recordRecentDb(db, "u1", visto("hades", 1));
    await db.query(`delete from "user" where id = 'u1'`);
    expect(await getDados(db, "u1")).toEqual({ lista: [], vistos: [] });
  });
});
