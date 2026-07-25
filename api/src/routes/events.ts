/**
 * Événements et calendrier (F-EVT).
 *
 *   GET  /events            liste publique (phase calculée à la lecture)
 *   GET  /events/:id        détail
 *   POST /events            création (entity_manager → publié ; membre → modéré)
 *   GET  /events/pending    file de modération (moderator+)
 *   POST /events/:id/approve · /reject
 *
 * La PHASE (before/during/after) est calculée en SQL à chaque lecture à partir
 * de start_date/end_date — toujours fraîche, sans colonne générée ni cron
 * (amélioration par rapport au SFD, cf. plan §1).
 */
import { zValidator } from "@hono/zod-validator";
import { type SQL, and, asc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { entity, event } from "../db/schema/business";
import { eventType as eventTypeEnum } from "../db/schema/enums";
import { user, member, organization } from "../db/schema/auth";
import { notFound, forbidden } from "../lib/errors";
import { env } from "../env";
import { asGeoJSON } from "../lib/geojson";
import { newId } from "../lib/ids";
import { sendEventApprovedEmail, sendEventRejectedEmail } from "../lib/mailer";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requirePlatformRole } from "../middleware/require-platform";
import type { SessionVars } from "../middleware/session";

// Expression SQL de la phase (référence les colonnes brutes de `event`).
const PHASE = sql<string>`CASE
  WHEN start_date > now() THEN 'before'
  WHEN (end_date IS NULL OR end_date >= now()) AND start_date <= now() THEN 'during'
  ELSE 'after' END`;

const listQuery = z.object({
  type: z.string().optional(),
  phase: z.enum(["before", "during", "after"]).optional(),
  page: z.coerce.number().int().min(1).max(100).default(1),
});

const createSchema = z.object({
  title: z.string().min(3).max(255),
  type: z.enum(eventTypeEnum.enumValues),
  description: z.string().max(2000).optional(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
  location: z.string().optional(),
  isVirtual: z.boolean().default(false),
  liveUrl: z.string().url().optional(),
  registrationUrl: z.string().url().optional(),
  lang: z.string().default("fr"),
  tags: z.array(z.string()).default([]),
});

const PAGE = 20;

const updateSchema = createSchema.partial();

const selectFields = {
  id: event.id,
  title: event.title,
  type: event.type,
  description: event.description,
  startDate: event.startDate,
  endDate: event.endDate,
  location: event.location,
  isVirtual: event.isVirtual,
  liveUrl: event.liveUrl,
  registrationUrl: event.registrationUrl,
  organizer: event.organizer,
  entityId: event.entityId,
  imageUrl: event.imageUrl,
  lang: event.lang,
  tags: event.tags,
  createdBy: event.createdBy,
  phase: PHASE,
};

export const eventsRoutes = new Hono<{ Variables: SessionVars & AuthedVars }>()
  .get("/", zValidator("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const conds: SQL[] = [eq(event.status, "approved")];
    if (q.type) {
      const types = q.type
        .split(",")
        .filter((t) => (eventTypeEnum.enumValues as readonly string[]).includes(t));
      if (types.length) conds.push(sql`${event.type} = ANY(${types}::event_type[])`);
    }
    if (q.phase) conds.push(sql`${PHASE} = ${q.phase}`);

    const where = and(...conds);

    const [countRow] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(event)
      .where(where);

    const rows = await db
      .select(selectFields)
      .from(event)
      .where(where)
      .orderBy(asc(event.startDate))
      .limit(PAGE)
      .offset((q.page - 1) * PAGE);

    return c.json({ data: rows, meta: { page: q.page, pageSize: PAGE, total: countRow?.total ?? 0 } });
  })

  .get("/pending", requireAuth, requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const rows = await db
      .select(selectFields)
      .from(event)
      .where(eq(event.status, "pending"))
      .orderBy(asc(event.startDate));
    return c.json(rows);
  })

  .get("/geojson", async (c) => {
    // Couche événements géolocalisés pour /map.
    const rows = await db
      .select({
        id: event.id,
        title: event.title,
        type: event.type,
        startDate: event.startDate,
        endDate: event.endDate,
        location: event.location,
        entityId: event.entityId,
        phase: PHASE,
        geometry: asGeoJSON<GeoJSON.Point>(event.coordinates),
      })
      .from(event)
      .where(
        and(eq(event.status, "approved"), sql`coordinates IS NOT NULL`),
      )
      .limit(1000);

    return c.json({
      type: "FeatureCollection" as const,
      features: rows
        .filter((r) => r.geometry)
        .map((r) => ({
          type: "Feature" as const,
          geometry: r.geometry,
          properties: {
            id: r.id,
            title: r.title,
            type: r.type,
            startDate: r.startDate,
            endDate: r.endDate,
            location: r.location,
            entityId: r.entityId,
            phase: r.phase,
          },
        })),
    });
  })

  .get("/:id", async (c) => {
    const [row] = await db
      .select(selectFields)
      .from(event)
      .where(eq(event.id, c.req.param("id")))
      .limit(1);
    if (!row) throw notFound("Événement introuvable.");
    return c.json(row);
  })

  .post("/", requireAuth, zValidator("json", createSchema), async (c) => {
    const user = c.get("user");
    const body = c.req.valid("json");

    // L'utilisateur gère-t-il une entité ? (entity_manager → publication directe)
    const [managed] = await db
      .select({ entityId: organization.entityId, entityName: entity.name })
      .from(member)
      .innerJoin(organization, eq(organization.id, member.organizationId))
      .leftJoin(entity, eq(entity.id, organization.entityId))
      .where(eq(member.userId, user.id))
      .limit(1);

    const isEntityManager = Boolean(managed?.entityId);

    const [created] = await db
      .insert(event)
      .values({
        id: newId("event"),
        title: body.title,
        type: body.type,
        description: body.description ?? null,
        startDate: new Date(body.startDate),
        endDate: body.endDate ? new Date(body.endDate) : null,
        location: body.location ?? null,
        isVirtual: body.isVirtual,
        liveUrl: body.liveUrl ?? null,
        registrationUrl: body.registrationUrl ?? null,
        lang: body.lang,
        tags: body.tags,
        publisher: isEntityManager ? "entity" : "community",
        status: isEntityManager ? "approved" : "pending",
        entityId: managed?.entityId ?? null,
        organizer: managed?.entityName ?? null,
        createdBy: user.id,
      })
      .returning({ id: event.id, status: event.status });

    return c.json(created, 201);
  })

  .post("/:id/approve", requireAuth, requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const [row] = await db
      .update(event)
      .set({ status: "approved", publisher: "community", updatedAt: new Date() })
      .where(and(eq(event.id, c.req.param("id")), eq(event.status, "pending")))
      .returning({ id: event.id, title: event.title, createdBy: event.createdBy });
    if (!row) throw notFound("Événement introuvable ou déjà traité.");

    if (row.createdBy) {
      const [creator] = await db.select({ email: user.email }).from(user).where(eq(user.id, row.createdBy)).limit(1);
      const eventUrl = `${env.BETTER_AUTH_URL}/event/${row.id}`;
      sendEventApprovedEmail(creator?.email ?? "", row.title, eventUrl).catch(() => {});
    }

    return c.json({ status: "approved" });
  })

  .post("/:id/reject", requireAuth, requirePlatformRole("moderator", "admin", "asa"), zValidator("json", z.object({ reason: z.string().min(3).max(500) })), async (c) => {
    const body = c.req.valid("json");
    const [row] = await db
      .update(event)
      .set({ status: "rejected", description: `[REJECTED] ${body.reason}`, updatedAt: new Date() })
      .where(and(eq(event.id, c.req.param("id")), eq(event.status, "pending")))
      .returning({ id: event.id, title: event.title, createdBy: event.createdBy });
    if (!row) throw notFound("Événement introuvable ou déjà traité.");

    if (row.createdBy) {
      const [creator] = await db.select({ email: user.email }).from(user).where(eq(user.id, row.createdBy)).limit(1);
      sendEventRejectedEmail(creator?.email ?? "", row.title, body.reason).catch(() => {});
    }

    return c.json({ status: "rejected" });
  })

  .patch("/:id", requireAuth, zValidator("json", updateSchema), async (c) => {
    const userId = c.get("user").id;
    const eventId = c.req.param("id");
    const body = c.req.valid("json");

    const [existing] = await db
      .select({ id: event.id, createdBy: event.createdBy, entityId: event.entityId, status: event.status })
      .from(event)
      .where(eq(event.id, eventId))
      .limit(1);
    if (!existing) throw notFound("Événement introuvable.");

    const isOwner = existing.createdBy === userId;
    let isManager = false;
    if (existing.entityId) {
      const [m] = await db
        .select({ id: member.id })
        .from(member)
        .innerJoin(organization, eq(organization.id, member.organizationId))
        .where(and(eq(organization.entityId, existing.entityId), eq(member.userId, userId)))
        .limit(1);
      isManager = Boolean(m);
    }
    if (!isOwner && !isManager) throw forbidden("Vous ne pouvez modifier que vos propres événements.");

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (body.title !== undefined) updates.title = body.title;
    if (body.type !== undefined) updates.type = body.type;
    if (body.description !== undefined) updates.description = body.description;
    if (body.startDate !== undefined) updates.startDate = new Date(body.startDate);
    if (body.endDate !== undefined) updates.endDate = body.endDate ? new Date(body.endDate) : null;
    if (body.location !== undefined) updates.location = body.location;
    if (body.isVirtual !== undefined) updates.isVirtual = body.isVirtual;
    if (body.liveUrl !== undefined) updates.liveUrl = body.liveUrl ?? null;
    if (body.registrationUrl !== undefined) updates.registrationUrl = body.registrationUrl ?? null;
    if (body.lang !== undefined) updates.lang = body.lang;
    if (body.tags !== undefined) updates.tags = body.tags;

    const [updated] = await db
      .update(event)
      .set(updates)
      .where(eq(event.id, eventId))
      .returning(selectFields);
    return c.json(updated);
  })

  .delete("/:id", requireAuth, async (c) => {
    const userId = c.get("user").id;
    const eventId = c.req.param("id");

    const [existing] = await db
      .select({ id: event.id, createdBy: event.createdBy, entityId: event.entityId, status: event.status })
      .from(event)
      .where(eq(event.id, eventId))
      .limit(1);
    if (!existing) throw notFound("Événement introuvable.");

    const isOwner = existing.createdBy === userId;
    let isManager = false;
    if (existing.entityId) {
      const [m] = await db
        .select({ id: member.id })
        .from(member)
        .innerJoin(organization, eq(organization.id, member.organizationId))
        .where(and(eq(organization.entityId, existing.entityId), eq(member.userId, userId)))
        .limit(1);
      isManager = Boolean(m);
    }
    if (!isOwner && !isManager) throw forbidden("Vous ne pouvez supprimer que vos propres événements.");

    await db.delete(event).where(eq(event.id, eventId));
    return c.json({ ok: true });
  });
