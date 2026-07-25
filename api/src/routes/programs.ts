/**
 * Programmes spatiaux d'entité (F-PRG).
 *
 *   GET    /programs                 liste paginée (+ filtre entity, domain, status)
 *   GET    /programs/:id             détail
 *   GET    /programs/slug/:slug      détail par slug (avec infos entité)
 *   POST   /programs                 création (auth + entity_manager)
 *   PATCH  /programs/:id             modification (auth + entity_manager)
 */
import { zValidator } from "@hono/zod-validator";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { program, entity } from "../db/schema/business";
import { programDomain, programStatus } from "../db/schema/enums";
import { notFound, forbidden } from "../lib/errors";
import { newId } from "../lib/ids";
import { slugify } from "../lib/slug";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requireOrg, type OrgVars } from "../middleware/require-org";
import type { SessionVars } from "../middleware/session";

const PAGE = 20;

const listQuery = z.object({
  entityId: z.string().optional(),
  domain: z.string().optional(),
  status: z.string().optional(),
  sort: z.enum(["newest", "oldest", "title"]).default("newest"),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).max(100).default(1),
});

const createSchema = z.object({
  entityId: z.string().min(1),
  title: z.string().min(3).max(255),
  domain: z.enum(programDomain.enumValues),
  status: z.enum(programStatus.enumValues).default("planned"),
  summary: z.string().max(500).optional(),
  content: z.string().max(10000).optional(),
  imageUrl: z.string().url().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  budget: z.string().max(100).optional(),
});

const patchSchema = z.object({
  title: z.string().min(3).max(255).optional(),
  domain: z.enum(programDomain.enumValues).optional(),
  status: z.enum(programStatus.enumValues).optional(),
  summary: z.string().max(500).optional().nullable(),
  content: z.string().max(10000).optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  budget: z.string().max(100).optional().nullable(),
});

export const programsRoutes = new Hono<{ Variables: SessionVars & AuthedVars & OrgVars }>()
  .get("/", zValidator("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const conds = [eq(program.moderationStatus, "approved")];
    if (q.entityId) conds.push(eq(program.entityId, q.entityId));
    if (q.domain) conds.push(eq(program.domain, q.domain as any));
    if (q.status) conds.push(eq(program.status, q.status as any));

    const orderBy =
      q.sort === "oldest"
        ? asc(program.createdAt)
        : q.sort === "title"
          ? asc(program.title)
          : desc(program.createdAt);

    const offset = (q.page - 1) * PAGE;
    const [rows, totalRow] = await Promise.all([
      db
        .select({
          id: program.id,
          entityId: program.entityId,
          title: program.title,
          slug: program.slug,
          domain: program.domain,
          status: program.status,
          summary: program.summary,
          imageUrl: program.imageUrl,
          startDate: program.startDate,
          endDate: program.endDate,
          budget: program.budget,
          entityName: entity.name,
          entitySlug: entity.slug,
          entityCountry: entity.country,
          entityLogoUrl: entity.logoUrl,
        })
        .from(program)
        .innerJoin(entity, eq(program.entityId, entity.id))
        .where(and(...conds))
        .orderBy(orderBy)
        .limit(PAGE)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(program)
        .innerJoin(entity, eq(program.entityId, entity.id))
        .where(and(...conds)),
    ]);

    let filtered = rows;
    if (q.search) {
      const s = q.search.toLowerCase();
      filtered = rows.filter(
        (r) =>
          r.title.toLowerCase().includes(s) ||
          (r.entityName ?? "").toLowerCase().includes(s),
      );
    }

    const total = q.search ? filtered.length : (totalRow[0]?.count ?? 0);
    const pageData = q.search ? filtered : rows;
    return c.json({
      data: pageData,
      meta: { total, page: q.page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  .get("/:id", async (c) => {
    const [row] = await db
      .select()
      .from(program)
      .where(eq(program.id, c.req.param("id")))
      .limit(1);
    if (!row) throw notFound("Programme introuvable.");
    return c.json(row);
  })

  .get("/slug/:slug", async (c) => {
    const [row] = await db
      .select({
        id: program.id,
        entityId: program.entityId,
        title: program.title,
        slug: program.slug,
        domain: program.domain,
        status: program.status,
        summary: program.summary,
        content: program.content,
        imageUrl: program.imageUrl,
        startDate: program.startDate,
        endDate: program.endDate,
        budget: program.budget,
        publishedAt: program.publishedAt,
        createdAt: program.createdAt,
        entityName: entity.name,
        entitySlug: entity.slug,
        entityCountry: entity.country,
        entityLogoUrl: entity.logoUrl,
      })
      .from(program)
      .innerJoin(entity, eq(program.entityId, entity.id))
      .where(and(eq(program.slug, c.req.param("slug")), eq(program.moderationStatus, "approved")))
      .limit(1);
    if (!row) throw notFound("Programme introuvable.");
    return c.json(row);
  })

  .post("/", requireAuth, requireOrg, zValidator("json", createSchema), async (c) => {
    const user = c.get("user");
    const body = c.req.valid("json");
    const organizationId = c.get("organizationId");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.id, body.entityId), eq(entity.organizationId, organizationId)))
      .limit(1);
    if (!ent) throw forbidden("Vous ne gérez pas cette entité.");

    const baseSlug = slugify(body.title);
    let slug = baseSlug;
    let i = 2;
    while (true) {
      const existing = await db
        .select({ id: program.id })
        .from(program)
        .where(eq(program.slug, slug))
        .limit(1);
      if (!existing.length) break;
      slug = `${baseSlug}-${i++}`;
    }

    const [created] = await db
      .insert(program)
      .values({
        id: newId("program"),
        entityId: body.entityId,
        title: body.title,
        slug,
        domain: body.domain,
        status: body.status,
        summary: body.summary ?? null,
        content: body.content ?? null,
        imageUrl: body.imageUrl ?? null,
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
        budget: body.budget ?? null,
        moderationStatus: "approved",
        createdBy: user.id,
      })
      .returning({ id: program.id, slug: program.slug });

    return c.json(created, 201);
  })

  .patch("/:id", requireAuth, requireOrg, zValidator("json", patchSchema), async (c) => {
    const body = c.req.valid("json");
    const organizationId = c.get("organizationId");

    const [existing] = await db
      .select({ id: program.id, entityId: program.entityId })
      .from(program)
      .where(eq(program.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Programme introuvable.");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.id, existing.entityId), eq(entity.organizationId, organizationId)))
      .limit(1);
    if (!ent) throw forbidden("Vous ne gérez pas cette entité.");

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (body.title !== undefined) {
      updates.title = body.title;
      updates.slug = slugify(body.title);
    }
    if (body.domain !== undefined) updates.domain = body.domain;
    if (body.status !== undefined) updates.status = body.status;
    if (body.summary !== undefined) updates.summary = body.summary;
    if (body.content !== undefined) updates.content = body.content;
    if (body.imageUrl !== undefined) updates.imageUrl = body.imageUrl;
    if (body.startDate !== undefined) updates.startDate = body.startDate ? new Date(body.startDate) : null;
    if (body.endDate !== undefined) updates.endDate = body.endDate ? new Date(body.endDate) : null;
    if (body.budget !== undefined) updates.budget = body.budget;

    await db.update(program).set(updates).where(eq(program.id, existing.id));
    return c.json({ ok: true });
  });
