/**
 * Découvertes d'entité (F-DIS).
 *
 *   GET    /discoveries               liste paginée (+ filtre entity, type)
 *   GET    /discoveries/:id           détail
 *   POST   /discoveries               création (auth + entity_manager)
 *   PATCH  /discoveries/:id           modification (auth + entity_manager)
 *   DELETE /discoveries/:id           suppression (auth + entity_manager)
 */
import { zValidator } from "@hono/zod-validator";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { discovery, entity } from "../db/schema/business";
import { discoveryType } from "../db/schema/enums";
import { notFound, forbidden } from "../lib/errors";
import { newId } from "../lib/ids";
import { slugify } from "../lib/slug";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requireOrg, type OrgVars } from "../middleware/require-org";
import type { SessionVars } from "../middleware/session";

const PAGE = 20;

const listQuery = z.object({
  entityId: z.string().optional(),
  type: z.string().optional(),
  sort: z.enum(["newest", "oldest", "title"]).default("newest"),
  page: z.coerce.number().int().min(1).max(100).default(1),
});

const createSchema = z.object({
  entityId: z.string().min(1),
  title: z.string().min(3).max(255),
  type: z.enum(discoveryType.enumValues),
  domain: z.string().min(1).max(100),
  summary: z.string().max(500).optional(),
  content: z.string().max(10000).optional(),
  imageUrl: z.string().url().optional(),
});

const patchSchema = z.object({
  title: z.string().min(3).max(255).optional(),
  type: z.enum(discoveryType.enumValues).optional(),
  domain: z.string().min(1).max(100).optional(),
  summary: z.string().max(500).optional().nullable(),
  content: z.string().max(10000).optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
});

export const discoveriesRoutes = new Hono<{ Variables: SessionVars & AuthedVars & OrgVars }>()
  .get("/", zValidator("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const conds = [eq(discovery.status, "approved")];
    if (q.entityId) conds.push(eq(discovery.entityId, q.entityId));
    if (q.type) conds.push(eq(discovery.type, q.type as any));

    const orderBy =
      q.sort === "oldest"
        ? asc(discovery.createdAt)
        : q.sort === "title"
          ? asc(discovery.title)
          : desc(discovery.createdAt);

    const offset = (q.page - 1) * PAGE;
    const [rows, totalRow] = await Promise.all([
      db
        .select({
          id: discovery.id,
          entityId: discovery.entityId,
          title: discovery.title,
          slug: discovery.slug,
          type: discovery.type,
          domain: discovery.domain,
          summary: discovery.summary,
          imageUrl: discovery.imageUrl,
          publishedAt: discovery.publishedAt,
        })
        .from(discovery)
        .where(and(...conds))
        .orderBy(orderBy)
        .limit(PAGE)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(discovery)
        .where(and(...conds)),
    ]);

    const total = totalRow[0]?.count ?? 0;
    return c.json({
      data: rows,
      meta: { total, page: q.page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  .get("/:id", async (c) => {
    const [row] = await db
      .select()
      .from(discovery)
      .where(eq(discovery.id, c.req.param("id")))
      .limit(1);
    if (!row) throw notFound("Découverte introuvable.");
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
        .select({ id: discovery.id })
        .from(discovery)
        .where(eq(discovery.slug, slug))
        .limit(1);
      if (!existing.length) break;
      slug = `${baseSlug}-${i++}`;
    }

    const [created] = await db
      .insert(discovery)
      .values({
        id: newId("entity"),
        entityId: body.entityId,
        title: body.title,
        slug,
        type: body.type,
        domain: body.domain,
        summary: body.summary ?? null,
        content: body.content ?? null,
        imageUrl: body.imageUrl ?? null,
        publishedAt: new Date(),
        status: "approved",
        createdBy: user.id,
      })
      .returning({ id: discovery.id, slug: discovery.slug });

    return c.json(created, 201);
  })

  .patch("/:id", requireAuth, requireOrg, zValidator("json", patchSchema), async (c) => {
    const body = c.req.valid("json");
    const organizationId = c.get("organizationId");

    const [existing] = await db
      .select({ id: discovery.id, entityId: discovery.entityId })
      .from(discovery)
      .where(eq(discovery.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Découverte introuvable.");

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
    if (body.type !== undefined) updates.type = body.type;
    if (body.domain !== undefined) updates.domain = body.domain;
    if (body.summary !== undefined) updates.summary = body.summary;
    if (body.content !== undefined) updates.content = body.content;
    if (body.imageUrl !== undefined) updates.imageUrl = body.imageUrl;

    await db.update(discovery).set(updates).where(eq(discovery.id, existing.id));
    return c.json({ ok: true });
  })

  .delete("/:id", requireAuth, requireOrg, async (c) => {
    const organizationId = c.get("organizationId");

    const [existing] = await db
      .select({ id: discovery.id, entityId: discovery.entityId })
      .from(discovery)
      .where(eq(discovery.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Découverte introuvable.");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.id, existing.entityId), eq(entity.organizationId, organizationId)))
      .limit(1);
    if (!ent) throw forbidden("Vous ne gérez pas cette entité.");

    await db.delete(discovery).where(eq(discovery.id, existing.id));
    return c.json({ ok: true });
  });
