/**
 * Programmes spatiaux d'entité (F-PRG).
 *
 *   GET    /programs                 liste paginée (+ filtre entity, domain, status, country, search SQL)
 *   GET    /programs/stats           agrégats (total actifs, pays, budget)
 *   GET    /programs/:id             détail
 *   GET    /programs/slug/:slug      détail par slug (avec partenaires + jalons)
 *   POST   /programs                 création (auth + entity_manager)
 *   PATCH  /programs/:id             modification (auth + entity_manager)
 */
import { zValidator } from "@hono/zod-validator";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { program, programMilestone, programPartner, entity } from "../db/schema/business";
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
  country: z.string().optional(),
  featured: z.coerce.boolean().optional(),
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
  countries: z.array(z.string().length(2)).max(55).default([]),
  featured: z.boolean().default(false),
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
  countries: z.array(z.string().length(2)).max(55).optional(),
  featured: z.boolean().optional(),
});

export const programsRoutes = new Hono<{ Variables: SessionVars & AuthedVars & OrgVars }>()

  // ── GET /programs ────────────────────────────────────────────────────────────
  .get("/", zValidator("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const conds = [eq(program.moderationStatus, "approved")];

    if (q.entityId) conds.push(eq(program.entityId, q.entityId));
    if (q.domain)   conds.push(eq(program.domain, q.domain as any));
    if (q.status)   conds.push(eq(program.status, q.status as any));
    if (q.featured) conds.push(eq(program.featured, true));

    // Filtre par pays (le code ISO est dans le tableau countries[])
    if (q.country) {
      conds.push(sql`${program.countries} @> ARRAY[${q.country}]::text[]`);
    }

    // Recherche SQL côté serveur (ilike sur titre + nom entité)
    if (q.search) {
      const pat = `%${q.search}%`;
      conds.push(
        or(
          ilike(program.title, pat),
          ilike(entity.name, pat),
        )!,
      );
    }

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
          countries: program.countries,
          featured: program.featured,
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

    const total = totalRow[0]?.count ?? 0;
    return c.json({
      data: rows,
      meta: { total, page: q.page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  // ── GET /programs/stats ──────────────────────────────────────────────────────
  .get("/stats", async (c) => {
    const [totals] = await db
      .select({
        total: sql<number>`count(*)::int`,
        active: sql<number>`count(*) filter (where ${program.status} = 'active')::int`,
        planned: sql<number>`count(*) filter (where ${program.status} = 'planned')::int`,
        completed: sql<number>`count(*) filter (where ${program.status} = 'completed')::int`,
      })
      .from(program)
      .where(eq(program.moderationStatus, "approved"));

    // Nombre de pays uniques couverts (déplie tous les tableaux countries[])
    const [countriesRow] = await db.execute(
      sql`SELECT count(DISTINCT c)::int AS countries_count
          FROM program, unnest(countries) AS c
          WHERE moderation_status = 'approved'`,
    ) as any;

    return c.json({
      total: totals?.total ?? 0,
      active: totals?.active ?? 0,
      planned: totals?.planned ?? 0,
      completed: totals?.completed ?? 0,
      countriesCount: (countriesRow as any)?.countries_count ?? 0,
    });
  })

  // ── GET /programs/:id ────────────────────────────────────────────────────────
  .get("/:id", async (c) => {
    const id = c.req.param("id");
    // Éviter que "slug" ou "stats" soient capturés ici
    if (id === "slug" || id === "stats") {
      throw notFound("Programme introuvable.");
    }
    const [row] = await db
      .select()
      .from(program)
      .where(eq(program.id, id))
      .limit(1);
    if (!row) throw notFound("Programme introuvable.");
    return c.json(row);
  })

  // ── GET /programs/slug/:slug ─────────────────────────────────────────────────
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
        countries: program.countries,
        featured: program.featured,
        objectives:   program.objectives,
        impacts:      program.impacts,
        analytics:    program.analytics,
        technologies: program.technologies,
        documents:    program.documents,
        publishedAt: program.publishedAt,
        createdAt: program.createdAt,
        entityName: entity.name,
        entitySlug: entity.slug,
        entityCountry: entity.country,
        entityLogoUrl: entity.logoUrl,
      })
      .from(program)
      .innerJoin(entity, eq(program.entityId, entity.id))
      .where(
        and(
          eq(program.slug, c.req.param("slug")),
          eq(program.moderationStatus, "approved"),
        ),
      )
      .limit(1);
    if (!row) throw notFound("Programme introuvable.");

    // Partenaires triés
    const partners = await db
      .select()
      .from(programPartner)
      .where(eq(programPartner.programId, row.id))
      .orderBy(asc(programPartner.sortOrder), asc(programPartner.name));

    // Jalons triés par date
    const milestones = await db
      .select()
      .from(programMilestone)
      .where(eq(programMilestone.programId, row.id))
      .orderBy(asc(programMilestone.sortOrder), asc(programMilestone.date));

    // Programmes connexes (même domaine, même entité exclue, 3 max)
    const related = await db
      .select({
        id: program.id,
        title: program.title,
        slug: program.slug,
        domain: program.domain,
        status: program.status,
        summary: program.summary,
        imageUrl: program.imageUrl,
        entityName: entity.name,
        entitySlug: entity.slug,
        entityLogoUrl: entity.logoUrl,
      })
      .from(program)
      .innerJoin(entity, eq(program.entityId, entity.id))
      .where(
        and(
          eq(program.domain, row.domain),
          eq(program.moderationStatus, "approved"),
          sql`${program.id} != ${row.id}`,
        ),
      )
      .orderBy(desc(program.createdAt))
      .limit(3);

    return c.json({ ...row, partners, milestones, related });
  })

  // ── POST /programs ───────────────────────────────────────────────────────────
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
        content: null,
        imageUrl: body.imageUrl ?? null,
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
        budget: body.budget ?? null,
        countries: body.countries,
        featured: body.featured,
        moderationStatus: "approved",
        createdBy: user.id,
      })
      .returning({ id: program.id, slug: program.slug });

    return c.json(created, 201);
  })

  // ── PATCH /programs/:id ──────────────────────────────────────────────────────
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
    if (body.domain    !== undefined) updates.domain    = body.domain;
    if (body.status    !== undefined) updates.status    = body.status;
    if (body.summary   !== undefined) updates.summary   = body.summary;
    if (body.content   !== undefined) updates.content   = body.content;
    if (body.imageUrl  !== undefined) updates.imageUrl  = body.imageUrl;
    if (body.startDate !== undefined) updates.startDate = body.startDate ? new Date(body.startDate) : null;
    if (body.endDate   !== undefined) updates.endDate   = body.endDate   ? new Date(body.endDate)   : null;
    if (body.budget    !== undefined) updates.budget    = body.budget;
    if (body.countries !== undefined) updates.countries = body.countries;
    if (body.featured  !== undefined) updates.featured  = body.featured;

    await db.update(program).set(updates).where(eq(program.id, existing.id));
    return c.json({ ok: true });
  });
