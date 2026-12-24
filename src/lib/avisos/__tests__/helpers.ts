import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Db } from "@/lib/conta/dados";

/** Banco de teste com as tabelas da conta e os usuários pedidos. */
export async function testDb(users: string[] = ["u1", "u2", "u3"]): Promise<Db> {
  const pg = new PGlite();
  await pg.exec(`create table "user" (id text primary key, name text not null default '', image text);`);
  await pg.exec(readFileSync("scripts/conta.sql", "utf8"));
  for (const u of users) await pg.query(`insert into "user" (id, name) values ($1, $2)`, [u, `Nome ${u}`]);
  return pg as unknown as Db;
}
