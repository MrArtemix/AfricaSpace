/**
 * API REST publique versionnée (F-API-01) + rate limiting (F-API-02).
 *
 * Auth par token Bearer (hash SHA-256 en base). Quotas par plan appliqués via
 * un compteur Postgres à fenêtre horaire :
 *   free 100/h · premium 1000/h · institutional illimité (RM-API-07).
 * En-têtes X-RateLimit-* sur chaque réponse ; Retry-After sur 429.
 *
 * Enveloppe : succès `{ data, meta }`, erreur `{ error: { code, message } }`
 * (format commun assuré par le handler global).
 */
import { zValidator } from "@hono/zod-validator";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { apiToken, apiUsageCounter, entity, event, mission } from "../db/schema/business";
import { entityType } from "../db/schema/enums";
import { AppError } from "../lib/errors";
import { hashApiToken } from "../lib/token";

const PLAN_LIMITS: Record<string, number> = {
  free: 100,
  premium: 1000,
  institutional: Number.POSITIVE_INFINITY,
};

type ApiVars = { plan: string };

const listQuery = z.object({
  country: z.string().optional(),
  type: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

export const publicV1Routes = new Hono<{ Variables: ApiVars }>()
  // --- Auth Bearer + rate limiting ---
  .use("*", async (c, next) => {
    const authz = c.req.header("Authorization");
    if (!authz?.startsWith("Bearer "))
      throw new AppError("UNAUTHORIZED", "Bearer token required.");

    const raw = authz.slice(7).trim();
    const [tok] = await db
      .select({
        id: apiToken.id,
        plan: apiToken.plan,
        expiresAt: apiToken.expiresAt,
      })
      .from(apiToken)
      .where(and(eq(apiToken.tokenHash, hashApiToken(raw)), isNull(apiToken.revokedAt)))
      .limit(1);

    if (!tok) throw new AppError("UNAUTHORIZED", "Invalid API token.");
    if (tok.expiresAt.getTime() < Date.now())
      throw new AppError("UNAUTHORIZED", "Token expired. Please generate a new one.");

    const limit = PLAN_LIMITS[tok.plan] ?? PLAN_LIMITS.free;
    if (Number.isFinite(limit)) {
      const windowStart = new Date();
      windowStart.setMinutes(0, 0, 0);
      const [row] = await db
        .insert(apiUsageCounter)
        .values({ tokenId: tok.id, windowStart, count: 1 })
        .onConflictDoUpdate({
          target: [apiUsageCounter.tokenId, apiUsageCounter.windowStart],
          set: { count: sql`${apiUsageCounter.count} + 1` },
        })
        .returning({ count: apiUsageCounter.count });

      const used = row?.count ?? 1;
      const resetEpoch = Math.floor((windowStart.getTime() + 3_600_000) / 1000);
      c.header("X-RateLimit-Limit", String(limit));
      c.header("X-RateLimit-Remaining", String(Math.max(0, (limit as number) - used)));
      c.header("X-RateLimit-Reset", String(resetEpoch));
      if (used > (limit as number)) {
        c.header("Retry-After", String(resetEpoch - Math.floor(Date.now() / 1000)));
        throw new AppError("RATE_LIMITED", "Rate limit exceeded for your plan.");
      }
    } else {
      c.header("X-RateLimit-Limit", "unlimited");
    }

    c.set("plan", tok.plan);
    // Marque la dernière utilisation (best-effort).
    void db
      .update(apiToken)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiToken.id, tok.id));
    await next();
  })

  .get("/entities", zValidator("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const conds = [eq(entity.verified, true)];
    if (q.country) conds.push(eq(entity.country, q.country));
    if (q.type && (entityType.enumValues as readonly string[]).includes(q.type))
      conds.push(eq(entity.type, q.type as (typeof entityType.enumValues)[number]));

    const rows = await db
      .select({
        slug: entity.slug,
        name: entity.name,
        acronym: entity.acronym,
        country: entity.country,
        type: entity.type,
        sectors: entity.sectors,
        website: entity.website,
        asaCertified: entity.asaCertified,
      })
      .from(entity)
      .where(and(...conds))
      .limit(q.limit)
      .offset((q.page - 1) * q.limit);

    return c.json({ data: rows, meta: { page: q.page, limit: q.limit } });
  })

  .get("/entities/:slug", async (c) => {
    const [row] = await db
      .select({
        slug: entity.slug,
        name: entity.name,
        acronym: entity.acronym,
        country: entity.country,
        type: entity.type,
        sectors: entity.sectors,
        languages: entity.languages,
        description: entity.description,
        website: entity.website,
        foundedYear: entity.foundedYear,
        asaCertified: entity.asaCertified,
      })
      .from(entity)
      .where(and(eq(entity.slug, c.req.param("slug")), eq(entity.verified, true)))
      .limit(1);
    if (!row) throw new AppError("NOT_FOUND", "Entity not found.");
    return c.json({ data: row });
  })

  .get("/events", async (c) => {
    const rows = await db
      .select({
        id: event.id,
        title: event.title,
        type: event.type,
        startDate: event.startDate,
        endDate: event.endDate,
        location: event.location,
        organizer: event.organizer,
      })
      .from(event)
      .where(and(eq(event.status, "approved"), gt(event.startDate, sql`now()`)))
      .orderBy(event.startDate)
      .limit(50);
    return c.json({ data: rows });
  })

  .get("/entities/:slug/missions", async (c) => {
    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.slug, c.req.param("slug")), eq(entity.verified, true)))
      .limit(1);
    if (!ent) throw new AppError("NOT_FOUND", "Entity not found.");

    const rows = await db
      .select({
        id: mission.id,
        entityId: mission.entityId,
        name: mission.name,
        description: mission.description,
        status: mission.status,
        startDate: mission.startDate,
        endDate: mission.endDate,
        createdAt: mission.createdAt,
      })
      .from(mission)
      .where(eq(mission.entityId, ent.id))
      .orderBy(mission.startDate);

    return c.json({
      data: rows,
      meta: { total: rows.length, page: 1, pageSize: rows.length, totalPages: 1 },
    });
  })

  .get("/news", async (c) => {
    return c.json({
      data: [],
      meta: { total: 0, page: 1, pageSize: 20, totalPages: 0 },
    });
  })

  .get("/training", async (c) => {
    return c.json({
      data: [],
      meta: { total: 0, page: 1, pageSize: 20, totalPages: 0 },
    });
  });
