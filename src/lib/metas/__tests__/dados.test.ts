import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/conta/dados";
import { getGoals, mergeGoals, setGoalDb, setShowGoal } from "../dados";

let db: Db;
let pg: PGlite;

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(`create table "user" (id text primary key, name text not null default '', image text);`);
  await pg.exec(readFileSync("scripts/conta.sql", "utf8"));
  await pg.exec(`insert into "user" (id, name) values ('ana12345x', 'Ana Souza'), ('bia12345x', 'Bia');`);
  db = { query: (text: string, params?: unknown[]) => pg.query(text, params) } as unknown as Db;
});

describe("metas na conta", () => {
  it("guarda, troca e apaga a meta de cada ano; cada pessoa tem as suas", async () => {
    await setGoalDb(db, "ana12345x", 2026, 24);
    await setGoalDb(db, "ana12345x", 2026, 30);
    await setGoalDb(db, "ana12345x", 2025, 12);
    await setGoalDb(db, "bia12345x", 2026, 5);
    expect(await getGoals(db, "ana12345x")).toEqual({ goals: { 2025: 12, 2026: 30 }, showGoal: false });
    await setGoalDb(db, "ana12345x", 2025, null);
    expect((await getGoals(db, "ana12345x")).goals).toEqual({ 2026: 30 });
  });

  it("mostrar a meta no perfil não mexe em mostrar a lista", async () => {
    await pg.exec(`insert into profile_settings (user_id, show_list) values ('ana12345x', true)`);
    await setShowGoal(db, "ana12345x", true);
    expect((await getGoals(db, "ana12345x")).showGoal).toBe(true);
    const { rows } = await pg.query<{ show_list: boolean }>(`select show_list from profile_settings where user_id = 'ana12345x'`);
    expect(rows[0].show_list).toBe(true);
  });

  it("juntar: a conta vence; anos só do navegador sobem", async () => {
    await setGoalDb(db, "ana12345x", 2026, 24);
    const merged = await mergeGoals(db, "ana12345x", { 2026: 10, 2027: 52 });
    expect(merged.goals).toEqual({ 2026: 24, 2027: 52 });
    expect((await getGoals(db, "ana12345x")).goals).toEqual({ 2026: 24, 2027: 52 });
  });
});
