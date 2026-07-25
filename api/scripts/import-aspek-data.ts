/**
 * Import des données ASPEX dans la base AfricaSpace.
 *
 * Lit les fichiers JSON transformés (entities-transformed.json,
 * events-transformed.json, team-members.json) et les insère dans les tables
 * Drizzle avec ON CONFLICT DO NOTHING — idempotent, relancable sans doublon.
 *
 * Usage : bun run scripts/import-aspek-data.ts
 */
import { readFileSync } from "fs";
import { join } from "path";
import { sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import {
  barometreMetric,
  entity,
  event,
  nicheVersion,
  teamMember,
} from "../src/db/schema/business";
import { point, pointFromGeoJSON } from "../src/lib/geojson";

const DATA_DIR = join(import.meta.dir, "data");
const BATCH = 100;

// ─── TYPES ──────────────────────────────────────────────────────

interface TransformedEntity {
  id: string;
  externalRef: string;
  slug: string;
  name: string;
  acronym: string | null;
  country: string | null;
  continent: string;
  type: string;
  sectors: string[];
  languages: string[];
  shortBio: string | null;
  description: string | null;
  website: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  socialLinks: Record<string, string>;
  foundedYear: number | null;
  staff: number | null;
  budget: string | null;
  verified: boolean;
  asaCertified: boolean;
  plan: string;
  coordinates: { lat: number; lng: number } | null;
  showCoordinates: boolean;
  createdAt: string;
}

interface TransformedEvent {
  id: string;
  title: string;
  type: string;
  description: string | null;
  startDate: string;
  endDate: string | null;
  location: string | null;
  isVirtual: boolean;
  liveUrl: string | null;
  publisher: string;
  status: string;
  organizer: string | null;
  lang: string;
  registrationUrl: string | null;
  tags: string[];
  createdAt: string;
}

interface TeamMemberRow {
  entityId: string;
  entityExternalRef: string;
  name: string;
  title: string | null;
}

function loadJson<T>(file: string): T[] {
  return JSON.parse(readFileSync(join(DATA_DIR, file), "utf-8"));
}

async function runInBatches<T>(
  label: string,
  rows: T[],
  fn: (batch: T[]) => Promise<void>,
) {
  let done = 0;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    await fn(batch);
    done += batch.length;
    const pct = ((done / rows.length) * 100).toFixed(0);
    process.stdout.write(`\r  ${label} ${done}/${rows.length} (${pct}%)`);
  }
  console.log();
}

// ─── MAIN ───────────────────────────────────────────────────────

async function main() {
  const entities = loadJson<TransformedEntity>("entities-transformed.json");
  const events = loadJson<TransformedEvent>("events-transformed.json");
  const members = loadJson<TeamMemberRow>("team-members.json");

  console.log(`\n📦 Données chargées :`);
  console.log(`   ${entities.length} entités`);
  console.log(`   ${events.length} événements`);
  console.log(`   ${members.length} team members\n`);

  // ── 1. Entités ──────────────────────────────────────────────

  let entInserted = 0;
  let entSkipped = 0;

  await runInBatches("Entités", entities, async (batch) => {
    const res = await db
      .insert(entity)
      .values(
        batch.map((e) => ({
          id: e.id,
          slug: e.slug,
          name: e.name,
          acronym: e.acronym ?? null,
          country: e.country ?? "XX",
          continent: e.continent,
          type: e.type as any,
          sectors: e.sectors as any,
          languages: e.languages ?? [],
          shortBio: e.shortBio ?? null,
          description: e.description ?? null,
          website: e.website ?? null,
          contactEmail: e.contactEmail ?? null,
          contactPhone: e.contactPhone ?? null,
          address: e.address ?? null,
          socialLinks: e.socialLinks ?? {},
          foundedYear: e.foundedYear ?? null,
          staff: e.staff ?? null,
          budget: e.budget ?? null,
          verified: e.verified,
          asaCertified: e.asaCertified,
          plan: (e.plan ?? "free") as any,
          showCoordinates: e.showCoordinates ?? false,
          ...(e.coordinates
            ? { coordinates: pointFromGeoJSON(point(e.coordinates.lng, e.coordinates.lat)) }
            : {}),
        })),
      )
      .onConflictDoNothing({ target: entity.slug })
      .returning({ id: entity.id });

    entInserted += res.length;
    entSkipped += batch.length - res.length;
  });

  console.log(`  ✅ ${entInserted} entités insérées, ${entSkipped} ignorées (doublons)\n`);

  // ── 2. Niche versions (snapshot) ────────────────────────────
  // Only for entities that actually exist in DB (inserted or already present).

  const existingRows = await db
    .select({ id: entity.id, slug: entity.slug })
    .from(entity);
  const existingIds = new Set(existingRows.map((r) => r.id));
  const slugToId = new Map(existingRows.map((r) => [r.slug, r.id]));

  // Build the list of entities that exist in DB, mapping JSON ID → DB ID
  const existingEntities = entities
    .filter((e) => existingIds.has(e.id) || slugToId.has(e.slug))
    .map((e) => ({
      ...e,
      dbId: existingIds.has(e.id) ? e.id : slugToId.get(e.slug)!,
    }));

  let nvInserted = 0;

  await runInBatches("Niche versions", existingEntities, async (batch) => {
    const res = await db
      .insert(nicheVersion)
      .values(
        batch.map((e) => ({
          id: `nvr_${e.dbId.replace("ent_", "")}`,
          entityId: e.dbId,
          snapshot: {
            name: e.name,
            acronym: e.acronym,
            country: e.country,
            continent: e.continent,
            type: e.type,
            sectors: e.sectors,
            languages: e.languages,
            shortBio: e.shortBio,
            description: e.description,
            website: e.website,
            contactEmail: e.contactEmail,
            contactPhone: e.contactPhone,
            address: e.address,
            socialLinks: e.socialLinks,
            foundedYear: e.foundedYear,
            staff: e.staff,
            budget: e.budget,
          },
          publishedAt: new Date(e.createdAt),
        })),
      )
      .onConflictDoNothing({ target: nicheVersion.id })
      .returning({ id: nicheVersion.id });

    nvInserted += res.length;
  });

  console.log(`  ✅ ${nvInserted} niche versions insérées\n`);

  // ── 3. Team members ─────────────────────────────────────────

  const validMembers = members.filter((m) => existingIds.has(m.entityId));

  let tmInserted = 0;

  await runInBatches("Team members", validMembers, async (batch) => {
    const res = await db
      .insert(teamMember)
      .values(
        batch.map((m, idx) => ({
          id: `tm_${m.entityId.replace("ent_", "")}_${String(idx).padStart(3, "0")}`,
          entityId: m.entityId,
          name: m.name,
          title: m.title ?? null,
          socialLinks: {},
          order: idx,
          isPublic: true,
        })),
      )
      .onConflictDoNothing({ target: teamMember.id })
      .returning({ id: teamMember.id });

    tmInserted += res.length;
  });

  console.log(`  ✅ ${tmInserted} team members insérés\n`);

  // ── 4. Événements ──────────────────────────────────────────

  let evtInserted = 0;

  await runInBatches("Événements", events, async (batch) => {
    const res = await db
      .insert(event)
      .values(
        batch.map((e) => ({
          id: e.id,
          title: e.title,
          type: e.type as any,
          description: e.description ?? null,
          startDate: new Date(e.startDate),
          endDate: e.endDate ? new Date(e.endDate) : null,
          location: e.location ?? null,
          isVirtual: e.isVirtual ?? false,
          liveUrl: e.liveUrl ?? null,
          publisher: (e.publisher ?? "entity") as any,
          status: (e.status ?? "approved") as any,
          organizer: e.organizer ?? null,
          lang: e.lang ?? "fr",
          registrationUrl: e.registrationUrl ?? null,
          tags: e.tags ?? [],
        })),
      )
      .onConflictDoNothing({ target: event.id })
      .returning({ id: event.id });

    evtInserted += res.length;
  });

  console.log(`  ✅ ${evtInserted} événements insérés\n`);

  // ── 5. Métriques baromètre ─────────────────────────────────

  const metrics = [
    { key: "satellites_active", value: "65", label: "Satellites africains en orbite", unit: "" },
    { key: "gov_budget_musd", value: "426", label: "Budget gouvernemental africain", unit: "MUSD" },
    { key: "countries_with_program", value: "21", label: "Pays avec programme spatial actif", unit: "" },
    { key: "africa_entities_count", value: "89", label: "Entités spatiales africaines", unit: "" },
    { key: "global_entities_count", value: "634", label: "Entités spatiales mondiales", unit: "" },
    { key: "global_countries_count", value: "95", label: "Pays couverts", unit: "" },
    { key: "asaf_agencies_count", value: "25", label: "Agences spatiales africaines", unit: "" },
  ];

  let metricInserted = 0;
  for (const m of metrics) {
    const res = await db
      .insert(barometreMetric)
      .values(m)
      .onConflictDoNothing({ target: barometreMetric.key })
      .returning({ key: barometreMetric.key });
    metricInserted += res.length;
  }

  console.log(`  ✅ ${metricInserted} métriques baromètre insérées\n`);

  // ── Récapitulatif ──────────────────────────────────────────

  const totals = await db
    .select({
      entities: sql<number>`count(*)::int`,
      countries: sql<number>`count(distinct country)::int`,
    })
    .from(entity);

  const tmCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(teamMember);

  const evtCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(event);

  const nvCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(nicheVersion);

  console.log("── Récapitulatif de l'import ──");
  console.log(`  Entités        : ${totals[0]?.entities ?? 0} (${totals[0]?.countries ?? 0} pays)`);
  console.log(`  Team members   : ${tmCount[0]?.count ?? 0}`);
  console.log(`  Événements     : ${evtCount[0]?.count ?? 0}`);
  console.log(`  Niche versions : ${nvCount[0]?.count ?? 0}`);

  await pool.end();
}

main().catch(async (err) => {
  console.error("❌ Import échoué :", err);
  await pool.end().catch(() => {});
  process.exit(1);
});
