/**
 * Édition autonome de la niche (F-ANN-05).
 *
 *   GET   /niche                 la fiche gérée par l'utilisateur courant
 *   PATCH /niche                 mise à jour (snapshot de version avant écriture)
 *   POST  /niche/logo-upload-url URL presignée R2 pour le logo
 *
 * Sécurité multi-tenant : on n'agit QUE sur l'entité liée à l'organisation
 * active (RM-ANN-21, enforcement applicatif + filtre organizationId).
 */
import { zValidator } from "@hono/zod-validator";
import { desc, eq, notInArray, asc } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { entity, nicheVersion } from "../db/schema/business";
import { sector as sectorEnum } from "../db/schema/enums";
import { asGeoJSON } from "../lib/geojson";
import { newId } from "../lib/ids";
import { notFound } from "../lib/errors";
import { buildEntityAssetKey, buildPublicUrl, getUploadUrl } from "../storage/r2";
import { requireAuth } from "../middleware/require-auth";
import { requireOrg, type OrgVars } from "../middleware/require-org";
import { requirePermission } from "../middleware/require-permission";

const patchSchema = z.object({
  shortBio: z.string().max(160).optional(),
  description: z.string().max(2000).optional(),
  website: z.string().url().optional().or(z.literal("")),
  contactEmail: z.string().email().optional().or(z.literal("")),
  contactPhone: z.string().max(40).optional(),
  address: z.string().max(255).optional(),
  foundedYear: z.number().int().min(1900).max(2100).optional(),
  staff: z.number().int().min(0).optional(),
  budget: z.string().max(60).optional(),
  logoUrl: z.string().url().optional().or(z.literal("")),
  bannerUrl: z.string().url().optional().or(z.literal("")),
  sectors: z.array(z.enum(sectorEnum.enumValues)).optional(),
  languages: z.array(z.string()).optional(),
  socialLinks: z.record(z.string()).optional(),
  showCoordinates: z.boolean().optional(),
});

const uploadSchema = z.object({
  kind: z.enum(["logo", "banner"]),
  contentType: z.string(),
  ext: z.string().max(5),
});

export const nicheRoutes = new Hono<{ Variables: OrgVars }>()
  .use(requireAuth)
  .use(requireOrg)

  .get("/", async (c) => {
    const orgId = c.get("organizationId");
    const [row] = await db
      .select({
        id: entity.id,
        slug: entity.slug,
        name: entity.name,
        acronym: entity.acronym,
        country: entity.country,
        type: entity.type,
        shortBio: entity.shortBio,
        description: entity.description,
        website: entity.website,
        contactEmail: entity.contactEmail,
        contactPhone: entity.contactPhone,
        address: entity.address,
        foundedYear: entity.foundedYear,
        staff: entity.staff,
        budget: entity.budget,
        logoUrl: entity.logoUrl,
        bannerUrl: entity.bannerUrl,
        sectors: entity.sectors,
        languages: entity.languages,
        socialLinks: entity.socialLinks,
        showCoordinates: entity.showCoordinates,
        coordinates: asGeoJSON<GeoJSON.Point>(entity.coordinates),
        verified: entity.verified,
        asaCertified: entity.asaCertified,
      })
      .from(entity)
      .where(eq(entity.organizationId, orgId))
      .limit(1);
    if (!row) throw notFound("Aucune niche associée à votre compte.");
    return c.json(row);
  })

  .patch(
    "/",
    requirePermission("niche", "update"),
    zValidator("json", patchSchema),
    async (c) => {
      const orgId = c.get("organizationId");
      const user = c.get("user");
      const body = c.req.valid("json");

      await db.transaction(async (tx) => {
        // Projeter coordinates en GeoJSON : ne jamais sélectionner la colonne
        // geography brute (le mapper planterait sur le WKB binaire).
        const [current] = await tx
          .select({
            id: entity.id,
            slug: entity.slug,
            name: entity.name,
            shortBio: entity.shortBio,
            description: entity.description,
            website: entity.website,
            contactEmail: entity.contactEmail,
            contactPhone: entity.contactPhone,
            address: entity.address,
            foundedYear: entity.foundedYear,
            staff: entity.staff,
            budget: entity.budget,
            logoUrl: entity.logoUrl,
            bannerUrl: entity.bannerUrl,
            sectors: entity.sectors,
            languages: entity.languages,
            socialLinks: entity.socialLinks,
            showCoordinates: entity.showCoordinates,
            coordinates: asGeoJSON<GeoJSON.Point>(entity.coordinates),
          })
          .from(entity)
          .where(eq(entity.organizationId, orgId))
          .limit(1);
        if (!current) throw notFound("Aucune niche associée à votre compte.");

        // Snapshot de version (RM-ANN-24) — on conserve les 10 derniers.
        await tx.insert(nicheVersion).values({
          id: newId("nicheVersion"),
          entityId: current.id,
          snapshot: current as unknown as Record<string, unknown>,
          publishedBy: user.id,
        });
        const keep = await tx
          .select({ id: nicheVersion.id })
          .from(nicheVersion)
          .where(eq(nicheVersion.entityId, current.id))
          .orderBy(desc(nicheVersion.publishedAt))
          .limit(10);
        if (keep.length === 10) {
          await tx
            .delete(nicheVersion)
            .where(
              notInArray(
                nicheVersion.id,
                keep.map((k) => k.id),
              ),
            );
        }

        // Nettoie les chaînes vides → null.
        const clean = Object.fromEntries(
          Object.entries(body).map(([k, v]) => [k, v === "" ? null : v]),
        );
        await tx
          .update(entity)
          .set({ ...clean, updatedAt: new Date() })
          .where(eq(entity.organizationId, orgId));
      });

      return c.json({ ok: true });
    },
  )

  .get("/versions", async (c) => {
    const orgId = c.get("organizationId");
    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(eq(entity.organizationId, orgId))
      .limit(1);
    if (!ent) throw notFound("Aucune niche associée à votre compte.");

    const versions = await db
      .select({
        id: nicheVersion.id,
        snapshot: nicheVersion.snapshot,
        publishedBy: nicheVersion.publishedBy,
        publishedAt: nicheVersion.publishedAt,
      })
      .from(nicheVersion)
      .where(eq(nicheVersion.entityId, ent.id))
      .orderBy(desc(nicheVersion.publishedAt))
      .limit(10);

    return c.json(versions);
  })

  .post("/logo-upload-url", zValidator("json", uploadSchema), async (c) => {
    const orgId = c.get("organizationId");
    const body = c.req.valid("json");
    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(eq(entity.organizationId, orgId))
      .limit(1);
    if (!ent) throw notFound("Aucune niche associée à votre compte.");

    const key = buildEntityAssetKey(ent.id, body.kind, newId("entity"), body.ext);
    const url = await getUploadUrl(key, body.contentType);
    return c.json({ url, publicUrl: buildPublicUrl(key) });
  });
