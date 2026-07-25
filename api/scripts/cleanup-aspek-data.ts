/**
 * Script de nettoyage des données ASPEX importées (Phase 8.1).
 *
 * Corrige :
 * 1. URLs HTTP → HTTPS
 * 2. Emails invalides (suppression)
 * 3. Noms d'équipe trop courts (≤ 2 caractères)
 * 4. URLs website sans schéma → https://
 * 5. Descriptions/triples espaces nettoyés
 *
 * Usage : `bun run scripts/cleanup-aspek-data.ts`
 */
import { sql } from "drizzle-orm";
import { db, pool } from "../src/db";

interface Fix {
  description: string;
  query: string;
  count: number;
}

const fixes: Fix[] = [
  {
    description: "URLs HTTP → HTTPS (website)",
    query: `UPDATE entity SET website = regexp_replace(website, '^http://', 'https://')
            WHERE website LIKE 'http://%' AND website NOT LIKE 'https://%'`,
    count: 0,
  },
  {
    description: "URLs HTTP → HTTPS (logo_url)",
    query: `UPDATE entity SET logo_url = regexp_replace(logo_url, '^http://', 'https://')
            WHERE logo_url LIKE 'http://%' AND logo_url NOT LIKE 'https://%'`,
    count: 0,
  },
  {
    description: "URLs HTTP → HTTPS (banner_url)",
    query: `UPDATE entity SET banner_url = regexp_replace(banner_url, '^http://', 'https://')
            WHERE banner_url LIKE 'http://%' AND banner_url NOT LIKE 'https://%'`,
    count: 0,
  },
  {
    description: "Emails invalides → NULL",
    query: `UPDATE entity SET contact_email = NULL
            WHERE contact_email IS NOT NULL
              AND contact_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$'`,
    count: 0,
  },
  {
    description: "Noms team_member trop courts (≤ 2 car.) → supprimés",
    query: `DELETE FROM team_member WHERE length(trim(name)) <= 2`,
    count: 0,
  },
  {
    description: "Triple+ espaces → double espace (descriptions)",
    query: `UPDATE entity SET description = regexp_replace(description, ' {3,}', '  ', 'g')
            WHERE description ~ ' {3,}'`,
    count: 0,
  },
  {
    description: "Triple+ espaces → double espace (short_bio)",
    query: `UPDATE entity SET short_bio = regexp_replace(short_bio, ' {3,}', '  ', 'g')
            WHERE short_bio ~ ' {3,}'`,
    count: 0,
  },
  {
    description: "Slugs > 80 caractères → tronqués",
    query: `UPDATE entity SET slug = left(slug, 80) WHERE length(slug) > 80`,
    count: 0,
  },
];

async function run() {
  console.log("\n🧹 Nettoyage des données ASPEX — AfricaSpace\n");
  console.log("─".repeat(60));

  for (const fix of fixes) {
    const result = await pool.query(fix.query);
    fix.count = result.rowCount ?? 0;
    const icon = fix.count > 0 ? "🔧" : "✅";
    console.log(`  ${icon}  ${fix.description.padEnd(45)} ${fix.count} ligne(s)`);
  }

  console.log("─".repeat(60));
  console.log("\n✨ Nettoyage terminé.\n");

  // Stats post-nettoyage.
  const { rows: [s] } = await pool.query(`
    SELECT
      (SELECT COUNT(*)::int FROM entity) AS entities,
      (SELECT COUNT(*)::int FROM entity WHERE contact_email IS NOT NULL) AS with_email,
      (SELECT COUNT(*)::int FROM entity WHERE website IS NOT NULL) AS with_website,
      (SELECT COUNT(*)::int FROM team_member) AS members
  `);
  console.log("📊 Stats post-nettoyage :");
  console.log(`   Entités : ${s.entities} | Avec email : ${s.with_email} | Avec site : ${s.with_website}`);
  console.log(`   Membres équipe : ${s.members}`);

  await pool.end();
}

run().catch((err) => {
  console.error("Erreur fatale :", err);
  process.exit(1);
});
