/**
 * Pipeline de migration complet :
 *   1. prelude.sql  — extensions Postgres (postgis, vector, pg_trgm)
 *   2. drizzle migrate — applique drizzle/0000_*.sql etc.
 *   3. postlude.sql — colonnes/index custom (tsvector généré, GIST, GIN)
 *
 * Exécuté par `bun run db:migrate`.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "./index";

async function runSqlFile(label: string, path: string) {
  const sql = readFileSync(path, "utf-8");
  console.log(`⏳ ${label} (${path})`);
  const client = await pool.connect();
  try {
    await client.query(sql);
    console.log(`✅ ${label}`);
  } finally {
    client.release();
  }
}

async function main() {
  await runSqlFile("Prelude", join("drizzle", "sql", "prelude.sql"));

  console.log("⏳ Drizzle migrate...");
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("✅ Drizzle migrate");

  await runSqlFile("Postlude", join("drizzle", "sql", "postlude.sql"));

  await pool.end();
  console.log("🎉 Toutes les migrations sont appliquées.");
}

main().catch(async (err) => {
  console.error("❌ Migration échouée :", err);
  await pool.end().catch(() => {});
  process.exit(1);
});
