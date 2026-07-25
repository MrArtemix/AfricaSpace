/**
 * Baromètre spatial africain (F-ASA-03).
 *
 *   GET /barometre           métriques (public) : valeurs manuelles + compteurs
 *                            live (entités référencées, prochain événement).
 *   PUT /barometre/:key      mise à jour manuelle (admin/asa, RM-ASA-06).
 *
 * Le compteur d'entités est calculé en direct depuis la base (RM-ASA temps réel
 * via polling côté client). Pas de dépendance temps réel externe.
 */
import { zValidator } from "@hono/zod-validator";
import { and, eq, gt, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { barometreMetric, entity, event } from "../db/schema/business";
import type { AuthedVars } from "../middleware/require-auth";
import { requireAuth } from "../middleware/require-auth";
import { requirePlatformRole } from "../middleware/require-platform";
import type { SessionVars } from "../middleware/session";

const upsertSchema = z.object({
  value: z.string().min(1),
  label: z.string().optional(),
  unit: z.string().optional(),
});

export const barometreRoutes = new Hono<{ Variables: SessionVars & AuthedVars }>()
  .get("/", async (c) => {
    const stored = await db
      .select({
        key: barometreMetric.key,
        value: barometreMetric.value,
        label: barometreMetric.label,
        unit: barometreMetric.unit,
        updatedAt: barometreMetric.updatedAt,
      })
      .from(barometreMetric);

    // Compteur live : entités africaines vérifiées référencées.
    const countRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(entity)
      .where(and(eq(entity.verified, true), eq(entity.continent, "Africa")));
    const count = countRows[0]?.count ?? 0;

    // Prochain événement africain majeur (RM-ASA-07).
    const [nextEvent] = await db
      .select({ title: event.title, startDate: event.startDate })
      .from(event)
      .where(and(gt(event.startDate, sql`now()`), sql`'major' = ANY(tags)`))
      .orderBy(event.startDate)
      .limit(1);

    return c.json({
      metrics: stored,
      live: {
        entities_referenced: count,
        next_major_event: nextEvent?.title ?? null,
        next_major_event_date: nextEvent?.startDate ?? null,
      },
      updatedAt: new Date().toISOString(),
    });
  })

  .put(
    "/:key",
    requireAuth,
    requirePlatformRole("admin", "asa"),
    zValidator("json", upsertSchema),
    async (c) => {
      const key = c.req.param("key");
      const body = c.req.valid("json");
      const user = c.get("user");
      await db
        .insert(barometreMetric)
        .values({
          key,
          value: body.value,
          label: body.label ?? null,
          unit: body.unit ?? null,
          updatedBy: user.id,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: barometreMetric.key,
          set: {
            value: body.value,
            label: body.label ?? null,
            unit: body.unit ?? null,
            updatedBy: user.id,
            updatedAt: new Date(),
          },
        });
      return c.json({ ok: true });
    },
  );
