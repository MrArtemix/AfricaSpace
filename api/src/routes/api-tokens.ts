/**
 * Gestion des tokens d'API par l'utilisateur (F-API-01).
 *
 *   GET    /api-tokens        liste (sans le secret)
 *   POST   /api-tokens        création → renvoie le token EN CLAIR une seule fois
 *   DELETE /api-tokens/:id    révocation (soft)
 */
import { zValidator } from "@hono/zod-validator";
import { and, desc, eq, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { apiToken } from "../db/schema/business";
import { newId } from "../lib/ids";
import { notFound } from "../lib/errors";
import { generateApiToken, hashApiToken } from "../lib/token";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";

const createSchema = z.object({ name: z.string().min(1).max(80) });

const NINETY_DAYS = 90 * 24 * 60 * 60 * 1000;

export const apiTokensRoutes = new Hono<{ Variables: AuthedVars }>()
  .use(requireAuth)
  .get("/", async (c) => {
    const user = c.get("user");
    const rows = await db
      .select({
        id: apiToken.id,
        name: apiToken.name,
        plan: apiToken.plan,
        lastUsedAt: apiToken.lastUsedAt,
        expiresAt: apiToken.expiresAt,
        createdAt: apiToken.createdAt,
      })
      .from(apiToken)
      .where(and(eq(apiToken.userId, user.id), isNull(apiToken.revokedAt)))
      .orderBy(desc(apiToken.createdAt));
    return c.json(rows);
  })
  .post("/", zValidator("json", createSchema), async (c) => {
    const user = c.get("user");
    const { name } = c.req.valid("json");
    const raw = generateApiToken();
    const [row] = await db
      .insert(apiToken)
      .values({
        id: newId("apiToken"),
        userId: user.id,
        name,
        tokenHash: hashApiToken(raw),
        plan: "free",
        expiresAt: new Date(Date.now() + NINETY_DAYS),
      })
      .returning({ id: apiToken.id, expiresAt: apiToken.expiresAt });
    // `token` en clair renvoyé UNE seule fois (RM-API-03).
    return c.json({ id: row!.id, token: raw, expiresAt: row!.expiresAt }, 201);
  })
  .delete("/:id", async (c) => {
    const user = c.get("user");
    const [row] = await db
      .update(apiToken)
      .set({ revokedAt: new Date() })
      .where(and(eq(apiToken.id, c.req.param("id")), eq(apiToken.userId, user.id)))
      .returning({ id: apiToken.id });
    if (!row) throw notFound("Token introuvable.");
    return c.json({ ok: true });
  });
