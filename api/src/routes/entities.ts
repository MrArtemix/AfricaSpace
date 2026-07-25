/**
 * Annuaire des entités spatiales.
 *
 *   GET /entities         F-ANN-01 (liste paginée + recherche plein-texte)
 *                         F-ANN-02 (filtres multicritères + facettes)
 *   GET /entities/:slug   F-ANN-03 (fiche complète) — enrichie en S4
 *
 * Accès public. Les entités non vérifiées (verified=false) ne sont visibles
 * que des rôles moderator/admin/asa (RM-ANN-02).
 */
import { zValidator } from "@hono/zod-validator";
import { type SQL, and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { entity } from "../db/schema/business";
import { entityType, sector } from "../db/schema/enums";
import { notFound } from "../lib/errors";
import { asGeoJSON } from "../lib/geojson";
import { toPrefixTsQuery } from "../lib/search";
import type { SessionVars } from "../middleware/session";

const PAGE_SIZE = 20;
const MAX_PAGE = 100; // RM-ANN-04 : 2000 résultats max

const PRIVILEGED = new Set(["moderator", "admin", "asa"]);

const listQuery = z.object({
  search: z.string().optional(),
  country: z.string().optional(),
  type: z.string().optional(), // CSV d'entity_type
  sector: z.string().optional(), // CSV de sector
  language: z.string().optional(),
  asa: z.coerce.boolean().optional(),
  sort: z.enum(["relevance", "name", "created", "country"]).default("relevance"),
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
});

type Dimension = "country" | "type" | "sector";

/** Filtre les valeurs CSV contre les valeurs d'enum valides (RM-ANN A2). */
function parseEnumCsv<T extends string>(csv: string | undefined, allowed: readonly T[]): T[] {
  if (!csv) return [];
  const set = new Set<string>(allowed);
  return csv
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is T => set.has(s));
}

export const entitiesRoutes = new Hono<{ Variables: SessionVars }>()
  .get("/", zValidator("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const role = (c.get("user") as { role?: string } | null)?.role ?? null;
    const canSeeUnverified = role ? PRIVILEGED.has(role) : false;

    const tsq = toPrefixTsQuery(q.search);
    const types = parseEnumCsv(q.type, entityType.enumValues);
    const sectors = parseEnumCsv(q.sector, sector.enumValues);

    // Construit les conditions WHERE, en excluant éventuellement une dimension
    // (pour le calcul des facettes sur les autres filtres actifs, RM-ANN-08).
    const buildConditions = (exclude?: Dimension): SQL[] => {
      const conds: SQL[] = [];
      if (!canSeeUnverified) conds.push(eq(entity.verified, true));
      if (tsq) conds.push(sql`search_vector @@ to_tsquery('simple', ${tsq})`);
      if (exclude !== "country" && q.country)
        conds.push(eq(entity.country, q.country));
      if (exclude !== "type" && types.length)
        conds.push(inArray(entity.type, types));
      if (exclude !== "sector" && sectors.length)
        conds.push(sql`${entity.sectors} && ${sectors}::sector[]`);
      if (q.language) conds.push(sql`${q.language} = ANY(${entity.languages})`);
      if (q.asa) conds.push(eq(entity.asaCertified, true));
      return conds;
    };

    const where = and(...buildConditions());

    // Tri : pertinence si recherche active, sinon repli sur le nom.
    const orderBy =
      q.sort === "relevance" && tsq
        ? sql`ts_rank(search_vector, to_tsquery('simple', ${tsq})) DESC`
        : q.sort === "created"
          ? desc(entity.createdAt)
          : q.sort === "country"
            ? asc(entity.country)
            : asc(entity.name);

    const offset = (q.page - 1) * PAGE_SIZE;

    const [rows, totalRow, countries, typeFacet, sectorFacet] =
      await Promise.all([
        db
          .select({
            id: entity.id,
            slug: entity.slug,
            name: entity.name,
            acronym: entity.acronym,
            country: entity.country,
            type: entity.type,
            sectors: entity.sectors,
            shortBio: entity.shortBio,
            logoUrl: entity.logoUrl,
            verified: entity.verified,
            asaCertified: entity.asaCertified,
          })
          .from(entity)
          .where(where)
          .orderBy(orderBy)
          .limit(PAGE_SIZE)
          .offset(offset),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(entity)
          .where(where),
        db
          .select({ value: entity.country, count: sql<number>`count(*)::int` })
          .from(entity)
          .where(and(...buildConditions("country")))
          .groupBy(entity.country)
          .orderBy(desc(sql`count(*)`)),
        db
          .select({ value: entity.type, count: sql<number>`count(*)::int` })
          .from(entity)
          .where(and(...buildConditions("type")))
          .groupBy(entity.type)
          .orderBy(desc(sql`count(*)`)),
        db.execute<{ value: string; count: number }>(
          sql`SELECT unnest(sectors)::text AS value, count(*)::int AS count
              FROM entity
              WHERE ${and(...buildConditions("sector")) ?? sql`true`}
              GROUP BY value ORDER BY count DESC`,
        ),
      ]);

    const total = totalRow[0]?.count ?? 0;
    const totalPages = Math.min(Math.ceil(total / PAGE_SIZE), MAX_PAGE);

    return c.json({
      data: rows,
      meta: {
        total,
        page: q.page,
        pageSize: PAGE_SIZE,
        totalPages,
        search: tsq ? q.search : null,
      },
      facets: {
        countries,
        types: typeFacet,
        sectors: sectorFacet.rows ?? [],
      },
    });
  })
  .get("/geojson", async (c) => {
    // F-CARTE-01 : entités géolocalisées en FeatureCollection GeoJSON.
    // RM-CARTE-01 : coordinates non null + verified (sauf privilégiés).
    // Public : uniquement show_coordinates = true (RM-ANN-13).
    const role = (c.get("user") as { role?: string } | null)?.role ?? null;
    const canSeeUnverified = role ? PRIVILEGED.has(role) : false;

    const conds: SQL[] = [sql`coordinates IS NOT NULL`];
    if (!canSeeUnverified) {
      conds.push(eq(entity.verified, true));
      conds.push(eq(entity.showCoordinates, true));
    }

    const rows = await db
      .select({
        slug: entity.slug,
        name: entity.name,
        acronym: entity.acronym,
        type: entity.type,
        country: entity.country,
        continent: entity.continent,
        sectors: entity.sectors,
        shortBio: entity.shortBio,
        logoUrl: entity.logoUrl,
        asaCertified: entity.asaCertified,
        verified: entity.verified,
        geometry: asGeoJSON<GeoJSON.Point>(entity.coordinates),
      })
      .from(entity)
      .where(and(...conds))
      .limit(2000);

    return c.json({
      type: "FeatureCollection" as const,
      features: rows
        .filter((r) => r.geometry)
        .map((r) => ({
          type: "Feature" as const,
          geometry: r.geometry,
          properties: {
            slug: r.slug,
            name: r.name,
            acronym: r.acronym,
            type: r.type,
            country: r.country,
            continent: r.continent,
            sectors: r.sectors,
            shortBio: r.shortBio,
            logoUrl: r.logoUrl,
            asaCertified: r.asaCertified,
            verified: r.verified,
          },
        })),
    });
  })
  .get("/stats", async (c) => {
    // Dashboard public : agrégats sur les entités vérifiées (pas de données factices).
    const role = (c.get("user") as { role?: string } | null)?.role ?? null;
    const canSeeUnverified = role ? PRIVILEGED.has(role) : false;
    const scope = canSeeUnverified ? sql`true` : eq(entity.verified, true);

    const [totals, byCountry, byType, byFoundedYear] = await Promise.all([
      db
        .select({
          total: sql<number>`count(*)::int`,
          countries: sql<number>`count(distinct ${entity.country})::int`,
          startups: sql<number>`count(*) filter (where ${entity.type} = 'startup')::int`,
          agencies: sql<number>`count(*) filter (where ${entity.type} = 'gov_agency')::int`,
          withFoundedYear: sql<number>`count(*) filter (where ${entity.foundedYear} is not null and ${entity.foundedYear} >= 1900 and ${entity.foundedYear} <= extract(year from now())::int + 1)::int`,
        })
        .from(entity)
        .where(scope),
      db
        .select({
          value: entity.country,
          count: sql<number>`count(*)::int`,
        })
        .from(entity)
        .where(scope)
        .groupBy(entity.country)
        .orderBy(desc(sql`count(*)`))
        .limit(15),
      db
        .select({
          value: entity.type,
          count: sql<number>`count(*)::int`,
        })
        .from(entity)
        .where(scope)
        .groupBy(entity.type)
        .orderBy(desc(sql`count(*)`)),
      db
        .select({
          year: entity.foundedYear,
          count: sql<number>`count(*)::int`,
        })
        .from(entity)
        .where(
          and(
            scope,
            sql`${entity.foundedYear} is not null`,
            sql`${entity.foundedYear} >= 1900`,
            sql`${entity.foundedYear} <= extract(year from now())::int + 1`,
          ),
        )
        .groupBy(entity.foundedYear)
        .orderBy(asc(entity.foundedYear)),
    ]);

    const t0 = totals[0] ?? {
      total: 0,
      countries: 0,
      startups: 0,
      agencies: 0,
      withFoundedYear: 0,
    };

    return c.json({
      totals: {
        entities: t0.total,
        countries: t0.countries,
        startups: t0.startups,
        agencies: t0.agencies,
        withFoundedYear: t0.withFoundedYear,
      },
      byCountry,
      byType,
      byFoundedYear: byFoundedYear
        .filter((r): r is { year: number; count: number } => r.year != null)
        .map((r) => ({ year: r.year, count: r.count })),
    });
  })
  .get("/:slug", async (c) => {
    const slug = c.req.param("slug");
    const role = (c.get("user") as { role?: string } | null)?.role ?? null;
    const canSeeUnverified = role ? PRIVILEGED.has(role) : false;

    const [row] = await db
      .select({
        id: entity.id,
        slug: entity.slug,
        name: entity.name,
        acronym: entity.acronym,
        country: entity.country,
        continent: entity.continent,
        type: entity.type,
        sectors: entity.sectors,
        languages: entity.languages,
        shortBio: entity.shortBio,
        description: entity.description,
        logoUrl: entity.logoUrl,
        bannerUrl: entity.bannerUrl,
        foundedYear: entity.foundedYear,
        staff: entity.staff,
        budget: entity.budget,
        website: entity.website,
        contactEmail: entity.contactEmail,
        contactPhone: entity.contactPhone,
        address: entity.address,
        socialLinks: entity.socialLinks,
        photos: entity.photos,
        expertiseDomains: entity.expertiseDomains,
        technologies: entity.technologies,
        cities: entity.cities,
        linkedinUrl: entity.linkedinUrl,
        twitterUrl: entity.twitterUrl,
        projects: entity.projects,
        satellites: entity.satellites,
        awards: entity.awards,
        funding: entity.funding,
        partners: entity.partners,
        coordinates: sql<GeoJSON.Point | null>`CASE WHEN show_coordinates THEN ${asGeoJSON(entity.coordinates)} ELSE NULL END`,
        verified: entity.verified,
        asaCertified: entity.asaCertified,
      })
      .from(entity)
      .where(eq(entity.slug, slug))
      .limit(1);

    if (!row) throw notFound("Entité introuvable.");
    if (!row.verified && !canSeeUnverified)
      throw notFound("Entité introuvable.");

    // Résout les partenaires (noms / slugs / acronymes) vers des fiches cliquables.
    const partnerNames = Array.isArray(row.partners) ? row.partners : [];
    let partnerLinks: { name: string; slug: string | null }[] = [];
    if (partnerNames.length > 0) {
      const matches = await db
        .select({
          name: entity.name,
          slug: entity.slug,
          acronym: entity.acronym,
        })
        .from(entity)
        .where(
          and(
            canSeeUnverified ? undefined : eq(entity.verified, true),
            or(
              inArray(entity.name, partnerNames),
              inArray(entity.slug, partnerNames),
              inArray(entity.acronym, partnerNames),
            ),
          ),
        );

      const byKey = new Map<string, string>();
      for (const m of matches) {
        byKey.set(m.name.toLowerCase(), m.slug);
        byKey.set(m.slug.toLowerCase(), m.slug);
        if (m.acronym) byKey.set(m.acronym.toLowerCase(), m.slug);
      }
      partnerLinks = partnerNames.map((name) => ({
        name,
        slug: byKey.get(name.toLowerCase()) ?? null,
      }));
    }

    return c.json({ ...row, partnerLinks });
  });
