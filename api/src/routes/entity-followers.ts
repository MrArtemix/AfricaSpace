/**
 * Abonnements d'utilisateurs à des entités (F-NOTIF).
 *
 *   POST   /entities/:id/follow       suivre (auth)
 *   DELETE /entities/:id/follow       ne plus suivre (auth)
 *   GET    /entities/:id/followers    liste des abonnés (public, anonymisé)
 *   GET    /me/following              entités suivies (auth)
 */
import { and, count, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../db";
import { entity, entityFollower } from "../db/schema/business";
import { notFound } from "../lib/errors";
import { newId } from "../lib/ids";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import type { SessionVars } from "../middleware/session";

export const entityFollowersRoutes = new Hono<{ Variables: SessionVars & AuthedVars }>()

  .post("/entities/:id/follow", requireAuth, async (c) => {
    const user = c.get("user");
    const entityId = c.req.param("id");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(eq(entity.id, entityId))
      .limit(1);
    if (!ent) throw notFound("Entité introuvable.");

    const [existing] = await db
      .select({ id: entityFollower.id })
      .from(entityFollower)
      .where(and(eq(entityFollower.userId, user.id), eq(entityFollower.entityId, entityId)))
      .limit(1);
    if (existing) return c.json({ ok: true, alreadyFollowing: true });

    await db.insert(entityFollower).values({
      id: newId("entity"),
      userId: user.id,
      entityId,
    });

    return c.json({ ok: true }, 201);
  })

  .delete("/entities/:id/follow", requireAuth, async (c) => {
    const user = c.get("user");
    const entityId = c.req.param("id");

    await db
      .delete(entityFollower)
      .where(and(eq(entityFollower.userId, user.id), eq(entityFollower.entityId, entityId)));

    return c.json({ ok: true });
  })

  .get("/entities/:id/followers", async (c) => {
    const entityId = c.req.param("id");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(eq(entity.id, entityId))
      .limit(1);
    if (!ent) throw notFound("Entité introuvable.");

    const [totalRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(entityFollower)
      .where(eq(entityFollower.entityId, entityId));

    return c.json({ count: totalRow?.count ?? 0 });
  })

  .get("/me/following", requireAuth, async (c) => {
    const user = c.get("user");

    const rows = await db
      .select({
        entityId: entityFollower.entityId,
        entityName: entity.name,
        entitySlug: entity.slug,
        entityLogo: entity.logoUrl,
        entityCountry: entity.country,
        followedAt: entityFollower.createdAt,
      })
      .from(entityFollower)
      .innerJoin(entity, eq(entity.id, entityFollower.entityId))
      .where(eq(entityFollower.userId, user.id));

    return c.json(rows);
  });
