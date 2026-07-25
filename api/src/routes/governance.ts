/**
 * Routes Platform Governance (PLAN §3.2 Phase 3).
 *
 *   GET    /admin/governance/config/:key     lire config
 *   PUT    /admin/governance/config/:key     écrire config (admin+)
 *   GET    /admin/governance/config          lister toute la config
 *   GET    /admin/governance/sectors         lister secteurs (enum + counts)
 *   GET    /admin/governance/countries       lister pays (distinct + counts)
 *   GET    /admin/governance/featured        lister entities en vedette
 *   POST   /admin/governance/featured        ajouter entity en vedette
 *   DELETE /admin/governance/featured/:id    retirer
 *   PUT    /admin/governance/featured/:id    réordonner
 *   POST   /admin/governance/announcement    créer annonce globale
 *   GET    /admin/governance/announcements   lister annonces
 *   DELETE /admin/governance/announcements/:id supprimer annonce
 *   GET    /admin/governance/stats           stats plateforme détaillées
 */
import { zValidator } from "@hono/zod-validator";
import { and, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import {
  entity,
  entityFollower,
  entityRequest,
  event,
  featuredEntity,
  platformConfig,
  publication,
  discovery,
  program,
  auditLog,
} from "../db/schema/business";
import { user, organization, member } from "../db/schema/auth";
import { notFound, badRequest } from "../lib/errors";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requirePlatformRole, requireMfa } from "../middleware/require-platform";
import type { SessionVars } from "../middleware/session";
import { nanoid } from "nanoid";

export const governanceRoutes = new Hono<{ Variables: SessionVars & AuthedVars }>()

  // ─── CONFIG KEY-VALUE ────────────────────────────────────────

  .get("/config", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const rows = await db.select().from(platformConfig);
    const config: Record<string, unknown> = {};
    for (const r of rows) {
      config[r.key] = r.value;
    }
    return c.json(config);
  })

  .get("/config/:key", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const [row] = await db
      .select()
      .from(platformConfig)
      .where(eq(platformConfig.key, c.req.param("key")))
      .limit(1);
    if (!row) throw notFound("Clé de config introuvable.");
    return c.json(row);
  })

  .put("/config/:key", requireAuth, requirePlatformRole("admin", "asa"), requireMfa, async (c) => {
    const key = c.req.param("key");
    const value = await c.req.json();
    const currentUser = c.get("user");

    await db
      .insert(platformConfig)
      .values({ key, value, updatedBy: currentUser!.id })
      .onConflictDoUpdate({
        target: platformConfig.key,
        set: { value, updatedBy: currentUser!.id, updatedAt: new Date() },
      });

    return c.json({ ok: true, key });
  })

  // ─── SECTORS (from enum + entity counts) ────────────────────

  .get("/sectors", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const sectors = [
      "earth_observation", "telecom", "navigation", "exploration",
      "launch_services", "education", "media", "defense",
    ];

    const counts = await db
      .select({
        sector: sql<string>`unnest(${entity.sectors})`,
        count: sql<number>`count(*)::int`,
      })
      .from(entity)
      .where(sql`${entity.archivedAt} IS NULL`)
      .groupBy(sql`unnest(${entity.sectors})`);

    const countMap = new Map<string, number>();
    for (const r of counts) {
      if (r.sector) countMap.set(r.sector, r.count);
    }

    return c.json(
      sectors.map((s) => ({
        key: s,
        count: countMap.get(s) ?? 0,
      }))
    );
  })

  // ─── COUNTRIES (from entity distinct + counts) ──────────────

  .get("/countries", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const rows = await db
      .select({
        country: entity.country,
        count: sql<number>`count(*)::int`,
      })
      .from(entity)
      .where(sql`${entity.archivedAt} IS NULL AND ${entity.country} IS NOT NULL`)
      .groupBy(entity.country)
      .orderBy(desc(sql`count(*)::int`));

    return c.json(rows.map((r) => ({ country: r.country, count: r.count })));
  })

  // ─── FEATURED ENTITIES ──────────────────────────────────────

  .get("/featured", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const rows = await db
      .select({
        id: featuredEntity.id,
        entityId: featuredEntity.entityId,
        position: featuredEntity.position,
        createdAt: featuredEntity.createdAt,
        entityName: entity.name,
        entityType: entity.type,
        entityCountry: entity.country,
        entityVerified: entity.verified,
      })
      .from(featuredEntity)
      .innerJoin(entity, eq(entity.id, featuredEntity.entityId))
      .orderBy(featuredEntity.position);

    return c.json(rows);
  })

  .post("/featured", requireAuth, requirePlatformRole("admin", "asa"), requireMfa, async (c) => {
    const body = await c.req.json<{ entityId: string; position?: number }>();
    if (!body.entityId) throw badRequest("entityId requis.");

    const [ent] = await db.select({ id: entity.id }).from(entity).where(eq(entity.id, body.entityId)).limit(1);
    if (!ent) throw badRequest("Entité introuvable.");

    const existing = await db.select({ count: sql<number>`count(*)::int` }).from(featuredEntity);
    const pos = body.position ?? (existing[0]?.count ?? 0);

    const id = nanoid();
    await db.insert(featuredEntity).values({
      id,
      entityId: body.entityId,
      position: pos,
      addedBy: c.get("user")!.id,
    });

    return c.json({ id, ok: true });
  })

  .put("/featured/:id", requireAuth, requirePlatformRole("admin", "asa"), requireMfa, async (c) => {
    const body = await c.req.json<{ position: number }>();
    await db
      .update(featuredEntity)
      .set({ position: body.position })
      .where(eq(featuredEntity.id, c.req.param("id")));
    return c.json({ ok: true });
  })

  .delete("/featured/:id", requireAuth, requirePlatformRole("admin", "asa"), requireMfa, async (c) => {
    await db.delete(featuredEntity).where(eq(featuredEntity.id, c.req.param("id")));
    return c.json({ ok: true });
  })

  // ─── ANNOUNCEMENTS (stored in platform_config) ──────────────

  .get("/announcements", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const [row] = await db
      .select()
      .from(platformConfig)
      .where(eq(platformConfig.key, "announcements"))
      .limit(1);
    const list = (row?.value as Array<{ id: string; title: string; body: string; createdAt: string }>) ?? [];
    return c.json(list);
  })

  .post("/announcement", requireAuth, requirePlatformRole("admin", "asa"), requireMfa, async (c) => {
    const body = await c.req.json<{ title: string; body: string }>();
    if (!body.title || !body.body) throw badRequest("title et body requis.");

    const currentUser = c.get("user");
    const [existing] = await db
      .select()
      .from(platformConfig)
      .where(eq(platformConfig.key, "announcements"))
      .limit(1);

    const list = (existing?.value as Array<{ id: string; title: string; body: string; createdAt: string }>) ?? [];
    const newAnnouncement = {
      id: nanoid(),
      title: body.title,
      body: body.body,
      createdAt: new Date().toISOString(),
      createdBy: currentUser!.id,
    };
    list.push(newAnnouncement);

    await db
      .insert(platformConfig)
      .values({ key: "announcements", value: list, updatedBy: currentUser!.id })
      .onConflictDoUpdate({
        target: platformConfig.key,
        set: { value: list, updatedBy: currentUser!.id, updatedAt: new Date() },
      });

    return c.json({ ok: true, id: newAnnouncement.id });
  })

  .delete("/announcement/:id", requireAuth, requirePlatformRole("admin", "asa"), requireMfa, async (c) => {
    const [existing] = await db
      .select()
      .from(platformConfig)
      .where(eq(platformConfig.key, "announcements"))
      .limit(1);

    const list = (existing?.value as Array<{ id: string }>) ?? [];
    const filtered = list.filter((a) => a.id !== c.req.param("id"));

    await db
      .update(platformConfig)
      .set({ value: filtered, updatedAt: new Date() })
      .where(eq(platformConfig.key, "announcements"));

    return c.json({ ok: true });
  })

  // ─── STATS DÉTAILLÉES ──────────────────────────────────────

  .get("/stats", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const [
      entityCount,
      verifiedCount,
      certifiedCount,
      suspendedCount,
      userCount,
      eventCount,
      pubCount,
      discoveryCount,
      programCount,
      followerCount,
      pendingEntityRequests,
      orgCount,
      memberCount,
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(entity),
      db.select({ count: sql<number>`count(*)::int` }).from(entity).where(eq(entity.verified, true)),
      db.select({ count: sql<number>`count(*)::int` }).from(entity).where(eq(entity.asaCertified, true)),
      db.select({ count: sql<number>`count(*)::int` }).from(entity).where(sql`${entity.archivedAt} IS NOT NULL`),
      db.select({ count: sql<number>`count(*)::int` }).from(user),
      db.select({ count: sql<number>`count(*)::int` }).from(event),
      db.select({ count: sql<number>`count(*)::int` }).from(publication),
      db.select({ count: sql<number>`count(*)::int` }).from(discovery),
      db.select({ count: sql<number>`count(*)::int` }).from(program),
      db.select({ count: sql<number>`count(*)::int` }).from(entityFollower),
      db.select({ count: sql<number>`count(*)::int` }).from(entityRequest).where(eq(entityRequest.status, "pending")),
      db.select({ count: sql<number>`count(*)::int` }).from(organization),
      db.select({ count: sql<number>`count(*)::int` }).from(member),
    ]);

    return c.json({
      entities: {
        total: entityCount[0]?.count ?? 0,
        verified: verifiedCount[0]?.count ?? 0,
        certified: certifiedCount[0]?.count ?? 0,
        archived: suspendedCount[0]?.count ?? 0,
      },
      users: userCount[0]?.count ?? 0,
      organizations: orgCount[0]?.count ?? 0,
      members: memberCount[0]?.count ?? 0,
      content: {
        events: eventCount[0]?.count ?? 0,
        publications: pubCount[0]?.count ?? 0,
        discoveries: discoveryCount[0]?.count ?? 0,
        programs: programCount[0]?.count ?? 0,
      },
      followers: followerCount[0]?.count ?? 0,
      pendingEntityRequests: pendingEntityRequests[0]?.count ?? 0,
    });
  });
