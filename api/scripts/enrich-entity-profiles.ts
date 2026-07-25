/**
 * Enrichit 15–20 entités réelles avec le profil complet (Phase 2).
 * Idempotent : UPDATE par slug. Les ~600 autres entités restent inchangées.
 *
 * Usage : bun run scripts/enrich-entity-profiles.ts
 */
import { readFileSync } from "fs";
import { join } from "path";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { entity, mission } from "../src/db/schema/business";
import { newId } from "../src/lib/ids";

const DATA_FILE = join(import.meta.dir, "data", "entity-profiles-enriched.json");

type Project = { title: string; description: string; year: number | string };
type Satellite = { name: string; launchYear: number | string; status: string };
type Funding = { amount: string; year: number | string; source: string };
type MissionSeed = { name: string; description: string; year?: number; status?: string };

type EnrichedProfile = {
  slug: string;
  photos?: string[];
  expertiseDomains?: string[];
  technologies?: string[];
  cities?: string[];
  linkedinUrl?: string | null;
  twitterUrl?: string | null;
  projects?: Project[];
  satellites?: Satellite[];
  awards?: string[];
  funding?: Funding[];
  partners?: string[];
  /** Missions optionnelles à upsert dans la table mission */
  missions?: MissionSeed[];
};

async function main() {
  const profiles = JSON.parse(readFileSync(DATA_FILE, "utf-8")) as EnrichedProfile[];
  console.log(`\nEnrichissement de ${profiles.length} profils…\n`);

  let updated = 0;
  let missing = 0;
  let missionsInserted = 0;

  for (const p of profiles) {
    const [row] = await db
      .select({ id: entity.id, slug: entity.slug })
      .from(entity)
      .where(eq(entity.slug, p.slug))
      .limit(1);

    if (!row) {
      console.log(`  ⚠ slug introuvable : ${p.slug}`);
      missing++;
      continue;
    }

    await db
      .update(entity)
      .set({
        photos: p.photos ?? [],
        expertiseDomains: p.expertiseDomains ?? [],
        technologies: p.technologies ?? [],
        cities: p.cities ?? [],
        linkedinUrl: p.linkedinUrl ?? null,
        twitterUrl: p.twitterUrl ?? null,
        projects: p.projects ?? [],
        satellites: p.satellites ?? [],
        awards: p.awards ?? [],
        funding: p.funding ?? [],
        partners: p.partners ?? [],
        updatedAt: new Date(),
      })
      .where(eq(entity.id, row.id));

    updated++;
    console.log(`  ✅ ${p.slug}`);

    if (p.missions?.length) {
      const existing = await db
        .select({ name: mission.name })
        .from(mission)
        .where(eq(mission.entityId, row.id));
      const existingNames = new Set(existing.map((m) => m.name));

      for (const m of p.missions) {
        if (existingNames.has(m.name)) continue;
        const startDate = m.year
          ? new Date(Date.UTC(Number(m.year), 0, 1))
          : null;
        await db.insert(mission).values({
          id: newId("mission"),
          entityId: row.id,
          name: m.name,
          description: m.description,
          status: m.status ?? "active",
          startDate,
        });
        missionsInserted++;
        existingNames.add(m.name);
      }
    }
  }

  console.log(`\nRésultat : ${updated} profils enrichis, ${missing} manquants, ${missionsInserted} missions ajoutées.\n`);
  await pool.end();
}

main().catch(async (err) => {
  console.error(err);
  await pool.end().catch(() => {});
  process.exit(1);
});
