/**
 * Missions d'une entité (F-ANN-03).
 *
 *   GET    /entities/:entityId/missions   liste publique
 *   POST   /entities/:entityId/missions   ajout (auth + entity_manager)
 *   PATCH  /missions/:id                  modification (auth + entity_manager)
 *   DELETE /missions/:id                  suppression (auth + entity_manager)
 */
import { zValidator } from "@hono/zod-validator";
import { and, asc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { entity, mission } from "../db/schema/business";
import { notFound, forbidden } from "../lib/errors";
import { newId } from "../lib/ids";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requireOrg, type OrgVars } from "../middleware/require-org";
import type { SessionVars } from "../middleware/session";

const createSchema = z.object({
  name: z.string().min(2).max(255),
  description: z.string().max(2000).optional(),
  status: z.enum(["planned", "active", "completed"]).default("planned"),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

const patchSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  description: z.string().max(2000).optional().nullable(),
  status: z.enum(["planned", "active", "completed"]).optional(),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
});

export const missionsRoutes = new Hono<{ Variables: SessionVars & AuthedVars & OrgVars }>()

  .get("/entities/:entityId/missions", async (c) => {
    const entityId = c.req.param("entityId");
    const rows = await db
      .select({
        id: mission.id,
        name: mission.name,
        description: mission.description,
        status: mission.status,
        startDate: mission.startDate,
        endDate: mission.endDate,
      })
      .from(mission)
      .where(eq(mission.entityId, entityId))
      .orderBy(asc(mission.startDate));
    return c.json(rows);
  })

  .post("/entities/:entityId/missions", requireAuth, requireOrg, zValidator("json", createSchema), async (c) => {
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
      .insert(mission)
      .values({
        id: newId("mission"),
        entityId,
        name: body.name,
        description: body.description ?? null,
        status: body.status,
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
      })
      .returning({ id: mission.id, name: mission.name });

    return c.json(created, 201);
  })

  .patch("/missions/:id", requireAuth, requireOrg, zValidator("json", patchSchema), async (c) => {
    const body = c.req.valid("json");
    const organizationId = c.get("organizationId");

    const [existing] = await db
      .select({ id: mission.id, entityId: mission.entityId })
      .from(mission)
      .where(eq(mission.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Mission introuvable.");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.id, existing.entityId), eq(entity.organizationId, organizationId)))
      .limit(1);
    if (!ent) throw forbidden("Vous ne gérez pas cette entité.");

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = body.name;
    if (body.description !== undefined) updates.description = body.description;
    if (body.status !== undefined) updates.status = body.status;
    if (body.startDate !== undefined) updates.startDate = body.startDate ? new Date(body.startDate) : null;
    if (body.endDate !== undefined) updates.endDate = body.endDate ? new Date(body.endDate) : null;

    if (Object.keys(updates).length > 0) {
      await db.update(mission).set(updates).where(eq(mission.id, existing.id));
    }
    return c.json({ ok: true });
  })

  .delete("/missions/:id", requireAuth, requireOrg, async (c) => {
    const organizationId = c.get("organizationId");

    const [existing] = await db
      .select({ id: mission.id, entityId: mission.entityId })
      .from(mission)
      .where(eq(mission.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Mission introuvable.");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.id, existing.entityId), eq(entity.organizationId, organizationId)))
      .limit(1);
    if (!ent) throw forbidden("Vous ne gérez pas cette entité.");

    await db.delete(mission).where(eq(mission.id, existing.id));
    return c.json({ ok: true });
  });
