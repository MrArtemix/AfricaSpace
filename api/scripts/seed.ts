/**
 * Seed idempotent des entités (F-ANN-06).
 *
 * Lit `scripts/seed-entities.json`, valide chaque ligne (Zod), génère le slug
 * (RM-ANN-11) et insère en base avec ON CONFLICT (slug) DO NOTHING — relançable
 * sans doublon (RM-ANN-31). Les coordonnées sont insérées via ST_GeomFromGeoJSON.
 *
 * NB : jeu de DÉPART à des fins de démonstration. La collecte/vérification des
 * 200+ entités finales (jalon S7) reste à faire par l'équipe éditoriale.
 *
 *   bun run seed
 */
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db, pool } from "../src/db";
import { barometreMetric, entity, event } from "../src/db/schema/business";
import { entityType, sector } from "../src/db/schema/enums";
import { newId } from "../src/lib/ids";
import { point, pointFromGeoJSON } from "../src/lib/geojson";
import { slugify } from "../src/lib/slug";
import rows from "./seed-entities.json";

const RowSchema = z.object({
  name: z.string().min(2),
  acronym: z.string().optional(),
  country: z.string().length(2),
  type: z.enum(entityType.enumValues),
  sectors: z.array(z.enum(sector.enumValues)).default([]),
  languages: z.array(z.string()).default([]),
  shortBio: z.string().max(160).optional(),
  description: z.string().optional(),
  website: z.string().url().optional(),
  foundedYear: z.number().int().optional(),
  verified: z.boolean().default(true),
  asaCertified: z.boolean().default(false),
  lon: z.number().optional(),
  lat: z.number().optional(),
});

async function main() {
  let inserted = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const raw of rows) {
    const parsed = RowSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(
        `${(raw as { name?: string }).name ?? "?"} : ${parsed.error.issues[0]?.message}`,
      );
      continue;
    }
    const r = parsed.data;
    // Slug court et propre : acronyme si dispo (ex. /entity/nasrda), sinon nom.
    const slug = slugify(r.acronym ?? r.name);

    const hasCoords = typeof r.lon === "number" && typeof r.lat === "number";

    const res = await db
      .insert(entity)
      .values({
        id: newId("entity"),
        slug,
        name: r.name,
        acronym: r.acronym ?? null,
        country: r.country,
        continent: "Africa",
        type: r.type,
        sectors: r.sectors,
        languages: r.languages,
        shortBio: r.shortBio ?? null,
        description: r.description ?? null,
        website: r.website ?? null,
        foundedYear: r.foundedYear ?? null,
        verified: r.verified,
        asaCertified: r.asaCertified,
        ...(hasCoords
          ? { coordinates: pointFromGeoJSON(point(r.lon!, r.lat!)) }
          : {}),
      })
      .onConflictDoNothing({ target: entity.slug })
      .returning({ id: entity.id });

    if (res.length > 0) {
      inserted++;
      console.log(`  [+] ${r.acronym ?? r.name} (${r.country})`);
    } else {
      skipped++;
    }
  }

  // Métriques par défaut du baromètre (F-ASA-03). onConflictDoNothing pour ne
  // pas écraser les valeurs éditées par un admin.
  const metrics = [
    { key: "satellites_active", value: "65", label: "Satellites africains en orbite", unit: "" },
    { key: "gov_budget_musd", value: "426", label: "Budget gouvernemental africain", unit: "MUSD" },
    { key: "countries_with_program", value: "21", label: "Pays avec programme spatial actif", unit: "" },
  ];
  for (const m of metrics) {
    await db.insert(barometreMetric).values(m).onConflictDoNothing({
      target: barometreMetric.key,
    });
  }

  // Quelques événements de démonstration (dont un « major » africain qui
  // alimente le « prochain événement » du baromètre).
  const day = 24 * 60 * 60 * 1000;
  const events = [
    {
      id: "evt_seed_taifa",
      title: "Lancement du satellite Taifa-2 (Kenya)",
      type: "launch" as const,
      startDate: new Date(Date.now() + 12 * day),
      tags: ["major", "african", "launch"],
    },
    {
      id: "evt_seed_newspace",
      title: "NewSpace Africa Conference",
      type: "conference" as const,
      startDate: new Date(Date.now() + 35 * day),
      location: "Accra, Ghana",
      tags: ["major", "african"],
    },
    {
      id: "evt_seed_workshop",
      title: "African Space Generation Workshop",
      type: "training" as const,
      startDate: new Date(Date.now() + 50 * day),
      tags: ["african", "education"],
    },
  ];
  for (const ev of events) {
    await db
      .insert(event)
      .values({ ...ev, status: "approved", publisher: "community", lang: "fr" })
      .onConflictDoNothing({ target: event.id });
  }

  const totals = await db
    .select({
      count: sql<number>`count(*)::int`,
      countries: sql<number>`count(distinct country)::int`,
    })
    .from(entity);
  const count = totals[0]?.count ?? 0;
  const countries = totals[0]?.countries ?? 0;

  console.log("\n── Récapitulatif du seed ──");
  console.log(`  Insérées : ${inserted}`);
  console.log(`  Ignorées (déjà présentes) : ${skipped}`);
  if (errors.length) {
    console.log(`  Erreurs de validation : ${errors.length}`);
    for (const e of errors) console.log(`    ✗ ${e}`);
  }
  console.log(`  Total en base : ${count} entités, ${countries} pays.`);

  await pool.end();
}

main().catch(async (err) => {
  console.error("❌ Seed échoué :", err);
  await pool.end().catch(() => {});
  process.exit(1);
});
