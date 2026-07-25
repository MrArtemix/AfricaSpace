/**
 * Attend que Postgres accepte les connexions (utile après `docker compose up`).
 * Script de bootstrap : lecture directe de process.env tolérée ici.
 */
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL manquant.");
  process.exit(1);
}

const MAX_TRIES = 30;

for (let i = 1; i <= MAX_TRIES; i++) {
  const client = new pg.Client({ connectionString: url });
  try {
    await client.connect();
    await client.query("SELECT 1");
    await client.end();
    console.log("✅ Base de données prête.");
    process.exit(0);
  } catch {
    await client.end().catch(() => {});
    console.log(`⏳ Attente de la base (${i}/${MAX_TRIES})...`);
    await new Promise((r) => setTimeout(r, 1000));
  }
}

console.error("❌ Base de données injoignable après 30s.");
process.exit(1);
