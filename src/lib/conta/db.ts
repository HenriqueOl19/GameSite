import "server-only";
import { Pool } from "pg";

let pool: Pool | null = null;

/** Conexão com o Postgres (uma por instância do servidor). Sem DATABASE_URL, `null`. */
export function getPool(): Pool | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  pool ??= new Pool({ connectionString: url, max: 3 });
  return pool;
}
