import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Db } from "@/lib/conta/dados";

/** Banco em memória com o esquema real e 6 pessoas (u1..u6, "Pessoa Numero1"...). */
export async function testDb(): Promise<Db> {
  const pg = new PGlite();
  await pg.exec(`create table "user" (id text primary key, name text not null default '', image text, "createdAt" timestamptz not null default now());`);
  await pg.exec(readFileSync("scripts/conta.sql", "utf8"));
  const users = Array.from({ length: 6 }, (_, i) => `('u${i + 1}', 'Pessoa Numero${i + 1}', null, '2026-12-01T12:00:00Z')`).join(",");
  await pg.exec(`insert into "user" (id, name, image, "createdAt") values ${users};`);
  return pg as unknown as Db;
}
