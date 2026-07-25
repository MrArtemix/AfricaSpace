/**
 * Publications d'entité (F-PUB).
 *
 *   GET    /publications              liste paginée (+ filtre entity, type)
 *   GET    /publications/by-slug/:slug détail par slug (avec infos entité)
 *   GET    /publications/:id          détail
 *   POST   /publication              création (auth + entity_manager)
 *   PATCH  /publications/:id          modification (auth + entity_manager)
 *   DELETE /publications/:id          suppression (auth + entity_manager)
 */
import { zValidator } from "@hono/zod-validator";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { publication, entity } from "../db/schema/business";
import { publicationType, moderationStatus } from "../db/schema/enums";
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
  type: z.enum(publicationType.enumValues),
  summary: z.string().max(500).optional(),
  content: z.string().max(50000).optional(),
  author: z.string().max(255).optional(),
  imageUrl: z.string().url().optional(),
  lang: z.string().default("fr"),
  metadata: z.record(z.unknown()).optional(),
});

const patchSchema = z.object({
  title: z.string().min(3).max(255).optional(),
  type: z.enum(publicationType.enumValues).optional(),
  summary: z.string().max(500).optional().nullable(),
  content: z.string().max(50000).optional().nullable(),
  author: z.string().max(255).optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
  lang: z.string().optional(),
  metadata: z.record(z.unknown()).optional().nullable(),
});

export const publicationsRoutes = new Hono<{ Variables: SessionVars & AuthedVars & OrgVars }>()
  .get("/", zValidator("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const conds = [eq(publication.status, "approved")];
    if (q.entityId) conds.push(eq(publication.entityId, q.entityId));
    if (q.type) conds.push(eq(publication.type, q.type as any));

    const orderBy =
      q.sort === "oldest"
        ? asc(publication.publishedAt)
        : q.sort === "title"
          ? asc(publication.title)
          : desc(publication.publishedAt);

    const offset = (q.page - 1) * PAGE;
    const [rows, totalRow] = await Promise.all([
      db
        .select({
          id: publication.id,
          entityId: publication.entityId,
          title: publication.title,
          slug: publication.slug,
          type: publication.type,
          summary: publication.summary,
          author: publication.author,
          imageUrl: publication.imageUrl,
          lang: publication.lang,
          publishedAt: publication.publishedAt,
          entityName: entity.name,
          entitySlug: entity.slug,
          entityCountry: entity.country,
          entityLogoUrl: entity.logoUrl,
        })
        .from(publication)
        .innerJoin(entity, eq(publication.entityId, entity.id))
        .where(and(...conds))
        .orderBy(orderBy)
        .limit(PAGE)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(publication)
        .where(and(...conds)),
    ]);

    const total = totalRow[0]?.count ?? 0;
    return c.json({
      data: rows,
      meta: { total, page: q.page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  .get("/by-slug/:slug", async (c) => {
    const [row] = await db
      .select({
        id: publication.id,
        entityId: publication.entityId,
        title: publication.title,
        slug: publication.slug,
        type: publication.type,
        summary: publication.summary,
        content: publication.content,
        author: publication.author,
        imageUrl: publication.imageUrl,
        lang: publication.lang,
        publishedAt: publication.publishedAt,
        metadata: publication.metadata,
        createdAt: publication.createdAt,
        entityName: entity.name,
        entitySlug: entity.slug,
        entityCountry: entity.country,
        entityLogoUrl: entity.logoUrl,
      })
      .from(publication)
      .innerJoin(entity, eq(publication.entityId, entity.id))
      .where(and(eq(publication.slug, c.req.param("slug")), eq(publication.status, "approved")))
      .limit(1);
    if (!row) throw notFound("Publication introuvable.");
    return c.json(row);
  })

  .get("/:id", async (c) => {
    const [row] = await db
      .select()
      .from(publication)
      .where(eq(publication.id, c.req.param("id")))
      .limit(1);
    if (!row) throw notFound("Publication introuvable.");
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
        .select({ id: publication.id })
        .from(publication)
        .where(eq(publication.slug, slug))
        .limit(1);
      if (!existing.length) break;
      slug = `${baseSlug}-${i++}`;
    }

    const [created] = await db
      .insert(publication)
      .values({
        id: newId("publication"),
        entityId: body.entityId,
        title: body.title,
        slug,
        type: body.type,
        summary: body.summary ?? null,
        content: body.content ?? null,
        author: body.author ?? null,
        imageUrl: body.imageUrl ?? null,
        lang: body.lang,
        publishedAt: new Date(),
        status: "approved",
        metadata: body.metadata ?? null,
        createdBy: user.id,
      })
      .returning({ id: publication.id, slug: publication.slug });

    return c.json(created, 201);
  })

  .patch("/:id", requireAuth, requireOrg, zValidator("json", patchSchema), async (c) => {
    const body = c.req.valid("json");
    const organizationId = c.get("organizationId");

    const [existing] = await db
      .select({ id: publication.id, entityId: publication.entityId })
      .from(publication)
      .where(eq(publication.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Publication introuvable.");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.id, existing.entityId), eq(entity.organizationId, organizationId)))
      .limit(1);
    if (!ent) throw forbidden("Vous ne gérez pas cette entité.");

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (body.title !== undefined) {
      updates.title = body.title;
      const baseSlug = slugify(body.title);
      let slug = baseSlug;
      let i = 2;
      while (true) {
        const [conflict] = await db
          .select({ id: publication.id })
          .from(publication)
          .where(and(eq(publication.slug, slug), sql`${publication.id} != ${existing.id}`))
          .limit(1);
        if (!conflict) break;
        slug = `${baseSlug}-${i++}`;
      }
      updates.slug = slug;
    }
    if (body.type !== undefined) updates.type = body.type;
    if (body.summary !== undefined) updates.summary = body.summary;
    if (body.content !== undefined) updates.content = body.content;
    if (body.author !== undefined) updates.author = body.author;
    if (body.imageUrl !== undefined) updates.imageUrl = body.imageUrl;
    if (body.lang !== undefined) updates.lang = body.lang;
    if (body.metadata !== undefined) updates.metadata = body.metadata;

    await db.update(publication).set(updates).where(eq(publication.id, existing.id));
    return c.json({ ok: true });
  })

  .delete("/:id", requireAuth, requireOrg, async (c) => {
    const organizationId = c.get("organizationId");

    const [existing] = await db
      .select({ id: publication.id, entityId: publication.entityId })
      .from(publication)
      .where(eq(publication.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Publication introuvable.");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.id, existing.entityId), eq(entity.organizationId, organizationId)))
      .limit(1);
    if (!ent) throw forbidden("Vous ne gérez pas cette entité.");

    await db.delete(publication).where(eq(publication.id, existing.id));
    return c.json({ ok: true });
  });
