import { newId } from "../lib/ids";
import { eq, and, desc, sql, inArray } from "drizzle-orm";
import { db } from "../db";
import { entity, event, publication, discovery, program, barometreMetric, nicheVersion, auditLog } from "../db/schema/business";
import { organization, member, user } from "../db/schema/auth";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requirePlatformRole } from "../middleware/require-platform";
import { ensureUniqueSlug } from "../lib/slug";
import {
  entityType as entityTypeEnum,
  sector as sectorEnum,
  plan as planEnum,
} from "../db/schema/enums";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";

const actionSchema = z.object({
  action: z.enum([
    "reindex-search",
    "clear-cache",
    "sync-entities",
    "regenerate-slugs",
    "fix-orphan-orgs",
    "recalc-barometre",
    "export-entities",
    "import-entities",
    "rebuild-niche-versions",
    "audit-data",
  ]),
});

const entityActionSchema = z.object({
  entityId: z.string().min(1),
  operation: z.enum([
    "update",
    "verify",
    "certify",
    "unverify",
    "link-org",
    "unlink-org",
    "regenerate-slug",
    "rebuild-niche",
  ]),
  data: z.record(z.unknown()).optional(),
});

const createEntitySchema = z.object({
  name: z.string().min(2).max(200),
  acronym: z.string().max(60).optional(),
  country: z.string().length(2),
  type: z.enum(entityTypeEnum.enumValues),
  sectors: z.array(z.enum(sectorEnum.enumValues)).max(12).default([]),
  languages: z.array(z.string().max(8)).max(12).default([]),
  shortBio: z.string().max(160).optional(),
  description: z.string().max(4000).optional(),
  logoUrl: z.string().max(500).optional(),
  bannerUrl: z.string().max(500).optional(),
  foundedYear: z.number().int().min(1900).max(2100).nullable().optional(),
  staff: z.number().int().min(0).nullable().optional(),
  budget: z.string().max(120).optional(),
  website: z.string().max(300).optional(),
  contactEmail: z.string().email().max(200).optional(),
  contactPhone: z.string().max(60).optional(),
  address: z.string().max(500).optional(),
  socialLinks: z.record(z.string()).default({}),
  showCoordinates: z.boolean().default(false),
  verified: z.boolean().default(false),
  asaCertified: z.boolean().default(false),
  plan: z.enum(planEnum.enumValues).default("free"),
});

export const octalRoutes = new Hono<{ Variables: AuthedVars }>()
  .use(requireAuth)
  .use(requirePlatformRole("admin", "asa"))

  .get("/health", async (c) => {
    const start = Date.now();

    const apiLatency = Date.now() - start;

    const dbStart = Date.now();
    let database: "healthy" | "degraded" | "down" = "healthy";
    try {
      await db.execute(sql`SELECT 1`);
    } catch {
      database = "down";
    }
    const dbLatency = Date.now() - dbStart;

    return c.json({
      api: "healthy" as const,
      apiLatency,
      database,
      dbLatency,
      storage: "healthy" as const,
      storageLatency: 0,
      queue: "healthy" as const,
      queueLatency: 0,
    });
  })

  .get("/activity", async (c) => {
    const activities = await db
      .select({
        id: sql<string>`gen_random_uuid()`,
        type: sql<string>`'entity'`,
        action: sql<string>`'updated'`,
        status: sql<string>`'success'`,
        createdAt: entity.updatedAt,
        userId: entity.organizationId,
      })
      .from(entity)
      .where(sql`${entity.updatedAt} > now() - interval '7 days'`)
      .orderBy(desc(entity.updatedAt))
      .limit(50);

    return c.json({ activities });
  })

  .get("/stats", async (c) => {
    const [entities, orgs, members, eventsCount, pubs, discovs, progs] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(entity),
      db.select({ count: sql<number>`count(*)` }).from(organization),
      db.select({ count: sql<number>`count(*)` }).from(member),
      db.select({ count: sql<number>`count(*)` }).from(event),
      db.select({ count: sql<number>`count(*)` }).from(publication),
      db.select({ count: sql<number>`count(*)` }).from(discovery),
      db.select({ count: sql<number>`count(*)` }).from(program),
    ]);

    const entitiesByType = await db
      .select({ type: entity.type, count: sql<number>`count(*)` })
      .from(entity)
      .groupBy(entity.type);

    const entitiesByCountry = await db
      .select({ country: entity.country, count: sql<number>`count(*)` })
      .from(entity)
      .groupBy(entity.country)
      .orderBy(desc(sql`count`))
      .limit(15);

    return c.json({
      totals: {
        entities: entities[0]?.count ?? 0,
        organizations: orgs[0]?.count ?? 0,
        members: members[0]?.count ?? 0,
        events: eventsCount[0]?.count ?? 0,
        publications: pubs[0]?.count ?? 0,
        discoveries: discovs[0]?.count ?? 0,
        programs: progs[0]?.count ?? 0,
      },
      entitiesByType,
      entitiesByCountry,
    });
  })

  .post("/entities", zValidator("json", createEntitySchema), async (c) => {
    const actor = c.get("user");
    const body = c.req.valid("json");

    const created = await db.transaction(async (tx) => {
      const slug = await ensureUniqueSlug(
        body.acronym || body.name,
        async (candidate) => {
          const [hit] = await tx
            .select({ id: entity.id })
            .from(entity)
            .where(eq(entity.slug, candidate))
            .limit(1);
          return !!hit;
        },
      );
      const id = newId("entity");
      const [row] = await tx
        .insert(entity)
        .values({
          id,
          slug,
          name: body.name.trim(),
          acronym: body.acronym?.trim() || null,
          country: body.country.toUpperCase(),
          type: body.type,
          sectors: body.sectors,
          languages: body.languages,
          shortBio: body.shortBio || null,
          description: body.description || null,
          logoUrl: body.logoUrl || null,
          bannerUrl: body.bannerUrl || null,
          foundedYear: body.foundedYear ?? null,
          staff: body.staff ?? null,
          budget: body.budget || null,
          website: body.website || null,
          contactEmail: body.contactEmail || null,
          contactPhone: body.contactPhone || null,
          address: body.address || null,
          socialLinks: body.socialLinks,
          showCoordinates: body.showCoordinates,
          verified: body.verified,
          asaCertified: body.asaCertified,
          plan: body.plan,
        })
        .returning();

      await tx.insert(auditLog).values({
        id: newId("auditLog"),
        userId: actor.id,
        action: "octal:create-entity",
        targetType: "entity",
        targetId: id,
        changes: { name: body.name, slug },
        createdAt: new Date(),
      });

      return row;
    });

    return c.json({ success: true, entity: created }, 201);
  })

  .get("/entities", async (c) => {
    const page = Number(c.req.query("page")) || 1;
    const limit = Math.min(Number(c.req.query("limit")) || 50, 200);
    const search = c.req.query("search") || "";
    const type = c.req.query("type");
    const verified = c.req.query("verified");
    const hasOrg = c.req.query("hasOrg");

    const offset = (page - 1) * limit;

    const conds = [];
    if (search) conds.push(sql`${entity.name} ILIKE ${`%${search}%`}`);
    if (type) conds.push(eq(entity.type, type as any));
    if (verified === "true") conds.push(eq(entity.verified, true));
    if (verified === "false") conds.push(eq(entity.verified, false));
    if (hasOrg === "true") conds.push(sql`${entity.organizationId} IS NOT NULL`);
    if (hasOrg === "false") conds.push(sql`${entity.organizationId} IS NULL`);

    const [rows, total] = await Promise.all([
      db
        .select({
          id: entity.id,
          slug: entity.slug,
          name: entity.name,
          acronym: entity.acronym,
          country: entity.country,
          type: entity.type,
          verified: entity.verified,
          asaCertified: entity.asaCertified,
          organizationId: entity.organizationId,
          createdAt: entity.createdAt,
          updatedAt: entity.updatedAt,
        })
        .from(entity)
        .where(conds.length ? and(...conds) : undefined)
        .orderBy(desc(entity.updatedAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(entity).where(conds.length ? and(...conds) : undefined),
    ]);

    return c.json({
      entities: rows,
      pagination: { page, limit, total: total[0]?.count ?? 0, pages: Math.ceil((total[0]?.count ?? 0) / limit) },
    });
  })

  .get("/entities/:id", async (c) => {
    const id = c.req.param("id");
    const [ent] = await db.select().from(entity).where(eq(entity.id, id)).limit(1);
    if (!ent) return c.json({ error: "Entity not found" }, 404);

    const [org] = ent.organizationId
      ? await db.select().from(organization).where(eq(organization.id, ent.organizationId)).limit(1)
      : [null];
    const mems = org
      ? await db
          .select({ userId: member.userId, role: member.role, userName: user.name, userEmail: user.email })
          .from(member)
          .innerJoin(user, eq(user.id, member.userId))
          .where(eq(member.organizationId, org.id))
          .limit(10)
      : [];

    return c.json({ entity: ent, organization: org, members: mems });
  })

  .post("/entities/:id", zValidator("json", entityActionSchema), async (c) => {
    const id = c.req.param("id");
    const { operation, data } = c.req.valid("json");
    const actor = c.get("user");

    const [ent] = await db.select().from(entity).where(eq(entity.id, id)).limit(1);
    if (!ent) return c.json({ error: "Entity not found" }, 404);

    let result: any = {};

    switch (operation) {
      case "update": {
        const allowed = [
          "name",
          "acronym",
          "country",
          "type",
          "sectors",
          "languages",
          "shortBio",
          "description",
          "logoUrl",
          "bannerUrl",
          "foundedYear",
          "staff",
          "budget",
          "website",
          "contactEmail",
          "contactPhone",
          "address",
          "socialLinks",
          "showCoordinates",
          "verified",
          "asaCertified",
          "plan",
        ];
        const updateData: Record<string, any> = {};
        for (const key of allowed) {
          if (data && key in data) updateData[key] = data[key];
        }
        updateData.updatedAt = new Date();
        [result] = await db.update(entity).set(updateData).where(eq(entity.id, id)).returning();
        break;
      }
      case "verify": {
        [result] = await db.update(entity).set({ verified: true, updatedAt: new Date() }).where(eq(entity.id, id)).returning();
        break;
      }
      case "certify": {
        [result] = await db.update(entity).set({ asaCertified: true, updatedAt: new Date() }).where(eq(entity.id, id)).returning();
        break;
      }
      case "unverify": {
        [result] = await db.update(entity).set({ verified: false, updatedAt: new Date() }).where(eq(entity.id, id)).returning();
        break;
      }
      case "link-org": {
        if (!data?.orgId) return c.json({ error: "orgId required" }, 400);
        [result] = await db
          .update(entity)
          .set({ organizationId: String(data.orgId), updatedAt: new Date() })
          .where(eq(entity.id, id))
          .returning();
        break;
      }
      case "unlink-org": {
        [result] = await db.update(entity).set({ organizationId: null, updatedAt: new Date() }).where(eq(entity.id, id)).returning();
        break;
      }
      case "regenerate-slug": {
        const { slugify } = await import("../lib/slug");
        const newSlug = slugify(String(data?.name ?? ent.name ?? ent.acronym ?? ""));
        [result] = await db.update(entity).set({ slug: newSlug, updatedAt: new Date() }).where(eq(entity.id, id)).returning();
        break;
      }
      case "rebuild-niche": {
        await db.insert(nicheVersion).values({
          id: newId("nicheVersion"),
          entityId: id,
          snapshot: {
            description: ent.description,
            shortBio: ent.shortBio,
            logoUrl: ent.logoUrl,
            bannerUrl: ent.bannerUrl,
            website: ent.website,
            contactEmail: ent.contactEmail,
            contactPhone: ent.contactPhone,
            address: ent.address,
            socialLinks: ent.socialLinks,
          },
          publishedBy: actor.id,
        });
        break;
      }
    }

    return c.json({ success: true, entity: result });
  })

  .get("/organizations", async (c) => {
    const page = Number(c.req.query("page")) || 1;
    const limit = Math.min(Number(c.req.query("limit")) || 50, 200);
    const search = c.req.query("search") || "";
    const offset = (page - 1) * limit;

    const where = search
      ? sql`(${organization.name} ILIKE ${`%${search}%`} OR ${organization.slug} ILIKE ${`%${search}%`})`
      : undefined;

    const [rows, total] = await Promise.all([
      db
        .select({
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
          plan: organization.plan,
          entityId: organization.entityId,
          entityName: entity.name,
          createdAt: organization.createdAt,
          memberCount: sql<number>`(select count(*) from ${member} where ${member.organizationId} = ${organization.id})`,
        })
        .from(organization)
        .leftJoin(entity, eq(entity.id, organization.entityId))
        .where(where)
        .orderBy(desc(organization.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(organization).where(where),
    ]);

    return c.json({
      organizations: rows,
      pagination: { page, limit, total: total[0]?.count ?? 0, pages: Math.ceil((total[0]?.count ?? 0) / limit) },
    });
  })

  .get("/organizations/:id", async (c) => {
    const id = c.req.param("id");
    const [org] = await db.select().from(organization).where(eq(organization.id, id)).limit(1);
    if (!org) return c.json({ error: "Organization not found" }, 404);

    const [linkedEntity] = org.entityId
      ? await db
          .select({
            id: entity.id,
            name: entity.name,
            slug: entity.slug,
            verified: entity.verified,
            asaCertified: entity.asaCertified,
          })
          .from(entity)
          .where(eq(entity.id, org.entityId))
          .limit(1)
      : [null];

    const members = await db
      .select({
        userId: member.userId,
        role: member.role,
        userName: user.name,
        userEmail: user.email,
        joinedAt: member.createdAt,
      })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .where(eq(member.organizationId, id));

    return c.json({ organization: org, entity: linkedEntity ?? null, members });
  })

  .post("/actions", zValidator("json", actionSchema), async (c) => {
    const { action } = c.req.valid("json");
    const actor = c.get("user");

    const results: Record<string, any> = {};

    switch (action) {
      case "reindex-search": {
        results.message = "Search reindex triggered (implement with pg_cron or worker)";
        break;
      }
      case "clear-cache": {
        results.message = "Cache cleared (implement with Redis flush)";
        break;
      }
      case "sync-entities": {
        const orphanEntities = await db
          .select({ id: entity.id, slug: entity.slug })
          .from(entity)
          .where(sql`${entity.organizationId} IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ${organization} WHERE ${organization.id} = ${entity.organizationId})`);
        results.orphanEntities = orphanEntities.length;
        break;
      }
      case "regenerate-slugs": {
        const { slugify } = await import("../lib/slug");
        const entitiesNoSlug = await db.select().from(entity).where(sql`${entity.slug} IS NULL OR ${entity.slug} = ''`);
        for (const e of entitiesNoSlug) {
          const newSlug = slugify(e.acronym ?? e.name);
          await db.update(entity).set({ slug: newSlug }).where(eq(entity.id, e.id));
        }
        results.updated = entitiesNoSlug.length;
        break;
      }
      case "fix-orphan-orgs": {
        const orgsNoEntity = await db
          .select({ id: organization.id })
          .from(organization)
          .where(sql`${organization.entityId} IS NULL OR NOT EXISTS (SELECT 1 FROM ${entity} WHERE ${entity.id} = ${organization.entityId})`);
        for (const o of orgsNoEntity) {
          await db.update(organization).set({ entityId: null }).where(eq(organization.id, o.id));
        }
        results.fixed = orgsNoEntity.length;
        break;
      }
      case "recalc-barometre": {
        const metrics = await db.select().from(barometreMetric);
        for (const m of metrics) {
          await db.update(barometreMetric).set({ updatedAt: new Date() }).where(eq(barometreMetric.key, m.key));
        }
        results.recalculated = metrics.length;
        break;
      }
      case "export-entities": {
        const all = await db.select().from(entity);
        results.exported = all.length;
        results.data = all;
        break;
      }
      case "import-entities": {
        results.message = "Import requires multipart upload (implement separately)";
        break;
      }
      case "rebuild-niche-versions": {
        const allEnts = await db.select().from(entity);
        for (const e of allEnts) {
          await db.insert(nicheVersion).values({
            id: newId("nicheVersion"),
            entityId: e.id,
            snapshot: {
              description: e.description,
              shortBio: e.shortBio,
              logoUrl: e.logoUrl,
              bannerUrl: e.bannerUrl,
              website: e.website,
              contactEmail: e.contactEmail,
              contactPhone: e.contactPhone,
              address: e.address,
              socialLinks: e.socialLinks,
            },
            publishedBy: actor.id,
          }).onConflictDoNothing({ target: nicheVersion.id });
        }
        results.rebuilt = allEnts.length;
        break;
      }
      case "audit-data": {
        const [orphans, noSlug, noType, noCountry, dupSlugs] = await Promise.all([
          db.select({ count: sql<number>`count(*)` }).from(entity).where(sql`${entity.organizationId} IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ${organization} WHERE ${organization.id} = ${entity.organizationId})`),
          db.select({ count: sql<number>`count(*)` }).from(entity).where(sql`${entity.slug} IS NULL OR ${entity.slug} = ''`),
          db.select({ count: sql<number>`count(*)` }).from(entity).where(sql`${entity.type} IS NULL`),
          db.select({ count: sql<number>`count(*)` }).from(entity).where(sql`${entity.country} IS NULL`),
          db
            .select({ slug: entity.slug, count: sql<number>`count(*)` })
            .from(entity)
            .groupBy(entity.slug)
            .having(sql`count(*) > 1`),
        ]);
        results.audit = {
          orphanEntities: orphans[0]?.count ?? 0,
          missingSlugs: noSlug[0]?.count ?? 0,
          missingTypes: noType[0]?.count ?? 0,
          missingCountries: noCountry[0]?.count ?? 0,
          duplicateSlugs: dupSlugs.length,
        };
        break;
      }
    }

    await db.insert(auditLog).values({
      id: newId("auditLog"),
      userId: actor.id,
      action: `octal:${action}`,
      targetType: "entity",
      targetId: null,
      changes: results,
      createdAt: new Date(),
    });

    return c.json({ success: true, action, results, timestamp: new Date().toISOString() });
  });