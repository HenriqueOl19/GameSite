// Cria/atualiza as tabelas do banco: as do login (Better Auth) e as da conta (conta.sql).
// Uso: npm run db:migrate  (lê DATABASE_URL do .env.local; não imprime segredos)
import { readFileSync } from "node:fs";
import { getMigrations } from "better-auth/db/migration";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL no .env.local.");
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: url });
try {
  // As opções que mudam o esquema precisam ser as mesmas de src/lib/conta/auth.ts.
  const { toBeCreated, toBeAdded, runMigrations } = await getMigrations({
    database: pool,
    account: { accountLinking: { enabled: true, trustedProviders: ["google", "discord"] } },
    user: { deleteUser: { enabled: true } },
  });
  console.log(`Login: tabelas novas: ${toBeCreated.map((t) => t.table).join(", ") || "nenhuma"}; tabelas com colunas novas: ${toBeAdded.length}.`);
  await runMigrations();
  await pool.query(readFileSync(new URL("./conta.sql", import.meta.url), "utf8"));
  console.log("Tabelas da conta prontas (list_items, recent_views, reviews, review_reports, submission_log, forum_topics, forum_replies, forum_reports, helpful_votes, profile_settings, price_watch, price_history, notifications, game_follows, price_alert_state).");
} catch (err) {
  console.error("Falhou:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
