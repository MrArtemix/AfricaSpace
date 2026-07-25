/**
 * Membres d'équipe d'entité (F-ENTITY-LEADERS).
 *
 *   GET    /entities/:entityId/team   liste publique
 *   POST   /entities/:entityId/team   ajout (auth + entity_manager)
 *   PATCH  /team/:id                  modification (auth + entity_manager)
 *   DELETE /team/:id                  suppression (auth + entity_manager)
 */
import { zValidator } from "@hono/zod-validator";
import { and, asc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { teamMember, entity } from "../db/schema/business";
import { notFound, forbidden } from "../lib/errors";
import { newId } from "../lib/ids";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requireOrg, type OrgVars } from "../middleware/require-org";
import type { SessionVars } from "../middleware/session";

const createSchema = z.object({
  name: z.string().min(2).max(150),
  title: z.string().max(150).optional(),
  bio: z.string().max(1000).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(50).optional(),
  order: z.number().int().min(0).default(0),
});

const patchSchema = z.object({
  name: z.string().min(2).max(150).optional(),
  title: z.string().max(150).optional().nullable(),
  bio: z.string().max(1000).optional().nullable(),
  email: z.string().email().optional().nullable(),
  phone: z.string().max(50).optional().nullable(),
  order: z.number().int().min(0).optional(),
  isPublic: z.boolean().optional(),
});

export const teamMembersRoutes = new Hono<{ Variables: SessionVars & AuthedVars & OrgVars }>()

  .get("/entities/:entityId/team", async (c) => {
    const entityId = c.req.param("entityId");
    const rows = await db
      .select({
        id: teamMember.id,
        name: teamMember.name,
        title: teamMember.title,
        bio: teamMember.bio,
        email: teamMember.email,
        order: teamMember.order,
      })
      .from(teamMember)
      .where(and(eq(teamMember.entityId, entityId), eq(teamMember.isPublic, true)))
      .orderBy(asc(teamMember.order));
    return c.json(rows);
  })

  .post("/entities/:entityId/team", requireAuth, requireOrg, zValidator("json", createSchema), async (c) => {
    const body = c.req.valid("json");
    const entityId = c.req.param("entityId");
    const organizationId = c.get("organizationId");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.id, entityId), eq(entity.organizationId, organizationId)))
      .limit(1);
    if (!ent) throw forbidden("Vous ne gérez pas cette entité.");

    const [created] = await db
      .insert(teamMember)
      .values({
        id: newId("teamMember"),
        entityId,
        name: body.name,
        title: body.title ?? null,
        bio: body.bio ?? null,
        email: body.email ?? null,
        phone: body.phone ?? null,
        order: body.order,
        isPublic: true,
      })
      .returning({ id: teamMember.id, name: teamMember.name });

    return c.json(created, 201);
  })

  .patch("/team/:id", requireAuth, requireOrg, zValidator("json", patchSchema), async (c) => {
    const body = c.req.valid("json");
    const organizationId = c.get("organizationId");

    const [existing] = await db
      .select({ id: teamMember.id, entityId: teamMember.entityId })
      .from(teamMember)
      .where(eq(teamMember.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Membre d'équipe introuvable.");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.id, existing.entityId), eq(entity.organizationId, organizationId)))
      .limit(1);
    if (!ent) throw forbidden("Vous ne gérez pas cette entité.");

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (body.name !== undefined) updates.name = body.name;
    if (body.title !== undefined) updates.title = body.title;
    if (body.bio !== undefined) updates.bio = body.bio;
    if (body.email !== undefined) updates.email = body.email;
    if (body.phone !== undefined) updates.phone = body.phone;
    if (body.order !== undefined) updates.order = body.order;
    if (body.isPublic !== undefined) updates.isPublic = body.isPublic;

    await db.update(teamMember).set(updates).where(eq(teamMember.id, existing.id));
    return c.json({ ok: true });
  })

  .delete("/team/:id", requireAuth, requireOrg, async (c) => {
    const organizationId = c.get("organizationId");

    const [existing] = await db
      .select({ id: teamMember.id, entityId: teamMember.entityId })
      .from(teamMember)
      .where(eq(teamMember.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Membre d'équipe introuvable.");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.id, existing.entityId), eq(entity.organizationId, organizationId)))
      .limit(1);
    if (!ent) throw forbidden("Vous ne gérez pas cette entité.");

    await db.delete(teamMember).where(eq(teamMember.id, existing.id));
    return c.json({ ok: true });
  });
