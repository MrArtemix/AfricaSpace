/**
 * Script de validation post-import des données ASPEX.
 *
 * Vérifie l'intégrité et la complétude des données importées.
 *
 * Usage : `bun run scripts/validate-import.ts`
 */
import { pool } from "../src/db";

interface Check {
  name: string;
  query: string;
  min: number;
  pass: boolean;
  actual: number | string;
}

const checks: Check[] = [
  {
    name: "Entités totales ≥ 600",
    query: "SELECT COUNT(*)::int AS n FROM entity",
    min: 600,
    pass: false,
    actual: 0,
  },
  {
    name: "Toutes les entités ont un nom",
    query: "SELECT COUNT(*)::int AS n FROM entity WHERE name IS NULL OR name = ''",
    min: 0,
    pass: false,
    actual: 0,
  },
  {
    name: "Toutes les entités ont un type",
    query: "SELECT COUNT(*)::int AS n FROM entity WHERE type IS NULL",
    min: 0,
    pass: false,
    actual: 0,
  },
  {
    name: "Niche versions ≥ 600",
    query: "SELECT COUNT(*)::int AS n FROM niche_version",
    min: 600,
    pass: false,
    actual: 0,
  },
  {
    name: "Team members ≥ 300",
    query: "SELECT COUNT(*)::int AS n FROM team_member",
    min: 300,
    pass: false,
    actual: 0,
  },
  {
    name: "Événements ≥ 50",
    query: "SELECT COUNT(*)::int AS n FROM event",
    min: 50,
    pass: false,
    actual: 0,
  },
  {
    name: "Métriques baromètre ≥ 5",
    query: "SELECT COUNT(*)::int AS n FROM barometre_metric",
    min: 5,
    pass: false,
    actual: 0,
  },
  {
    name: "Entités géolocalisées ≥ 40",
    query: "SELECT COUNT(*)::int AS n FROM entity WHERE coordinates IS NOT NULL",
    min: 40,
    pass: false,
    actual: 0,
  },
  {
    name: "Entités vérifiées ≥ 500",
    query: "SELECT COUNT(*)::int AS n FROM entity WHERE verified = true",
    min: 500,
    pass: false,
    actual: 0,
  },
  {
    name: "Types d'entités ≥ 5",
    query: "SELECT COUNT(DISTINCT type)::int AS n FROM entity",
    min: 5,
    pass: false,
    actual: 0,
  },
  {
    name: "Pays représentés ≥ 30",
    query: "SELECT COUNT(DISTINCT country)::int AS n FROM entity",
    min: 30,
    pass: false,
    actual: 0,
  },
  {
    name: "Aucun slug dupliqué",
    query: "SELECT COUNT(*)::int AS n FROM (SELECT slug FROM entity GROUP BY slug HAVING COUNT(*) > 1) d",
    min: 0,
    pass: false,
    actual: 0,
  },
  {
    name: "Entités africaines (continent=Africa) ≥ 80",
    query: "SELECT COUNT(*)::int AS n FROM entity WHERE continent = 'Africa'",
    min: 80,
    pass: false,
    actual: 0,
  },
];

async function run() {
  console.log("\n🌍 Validation des données ASPEX — AfricaSpace\n");
  console.log("─".repeat(60));

  let failures = 0;

  for (const check of checks) {
    const { rows } = await pool.query(check.query);
    const row = rows[0] as Record<string, unknown>;
    check.actual = Number(row?.n ?? 0);

    if (check.min === 0) {
      check.pass = check.actual === 0;
    } else {
      check.pass = check.actual >= check.min;
    }

    const icon = check.pass ? "✅" : "❌";
    const detail =
      check.min === 0
        ? `${check.actual} (attendu: 0)`
        : `${check.actual} ≥ ${check.min}`;
    console.log(`  ${icon}  ${check.name.padEnd(45)} ${detail}`);

    if (!check.pass) failures++;
  }

  console.log("─".repeat(60));

  if (failures === 0) {
    console.log("\n🎉 Toutes les validations passent !\n");
  } else {
    console.log(`\n⚠️  ${failures} échec(s) sur ${checks.length} vérifications.\n`);
    process.exit(1);
  }

  // Affiche aussi des stats résumé.
  const { rows: [s] } = await pool.query(`
    SELECT
      (SELECT COUNT(*)::int FROM entity) AS entities,
      (SELECT COUNT(*)::int FROM niche_version) AS niches,
      (SELECT COUNT(*)::int FROM team_member) AS members,
      (SELECT COUNT(*)::int FROM event) AS events,
      (SELECT COUNT(*)::int FROM barometre_metric) AS metrics,
      (SELECT COUNT(DISTINCT country)::int FROM entity) AS countries
  `);
  console.log("📊 Résumé :");
  console.log(`   Entités : ${s.entities} | Niches : ${s.niches} | Membres : ${s.members}`);
  console.log(`   Événements : ${s.events} | Métriques : ${s.metrics} | Pays : ${s.countries}`);

  await pool.end();
}

run().catch((err) => {
  console.error("Erreur fatale :", err);
  process.exit(1);
});
