/**
 * Demandes de contact entre utilisateurs et entités (F-CONTACT).
 *
 *   POST   /contact-requests              création (public, avec rate-limit)
 *   GET    /contact-requests              liste (auth + entity_manager sur entité)
 *   PATCH  /contact-requests/:id          traiter (auth + entity_manager)
 */
import { zValidator } from "@hono/zod-validator";
import { and, asc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { contactRequest, entity } from "../db/schema/business";
import { user, member } from "../db/schema/auth";
import { notFound, forbidden, badRequest } from "../lib/errors";
import { env } from "../env";
import { newId } from "../lib/ids";
import { sendContactRequestEmail } from "../lib/mailer";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requireOrg, type OrgVars } from "../middleware/require-org";
import type { SessionVars } from "../middleware/session";

const PAGE = 20;

const createSchema = z.object({
  recipientEntityId: z.string().min(1),
  subject: z.string().min(3).max(255),
  message: z.string().min(10).max(2000),
});

const patchSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().max(500).optional(),
});

const listQuery = z.object({
  entityId: z.string().optional(),
  status: z.enum(["pending", "approved", "rejected", "cancelled"]).optional(),
  page: z.coerce.number().int().min(1).max(100).default(1),
});

export const contactRequestsRoutes = new Hono<{ Variables: SessionVars & AuthedVars & OrgVars }>()
  .post("/", requireAuth, zValidator("json", createSchema), async (c) => {
    const sender = c.get("user");
    const body = c.req.valid("json");

    const [recipient] = await db
      .select({ id: entity.id, name: entity.name, organizationId: entity.organizationId })
      .from(entity)
      .where(eq(entity.id, body.recipientEntityId))
      .limit(1);
    if (!recipient) throw notFound("Entité destinataire introuvable.");

    const [created] = await db
      .insert(contactRequest)
      .values({
        id: newId("contactRequest"),
        senderId: sender.id,
        recipientEntityId: body.recipientEntityId,
        subject: body.subject,
        message: body.message,
        status: "pending",
      })
      .returning({ id: contactRequest.id, status: contactRequest.status });

    if (recipient.organizationId) {
      const [m] = await db
        .select({ email: user.email })
        .from(member)
        .innerJoin(user, eq(user.id, member.userId))
        .where(eq(member.organizationId, recipient.organizationId))
        .limit(1);
      const dashUrl = `${env.BETTER_AUTH_URL}/entity/${recipient.id}/admin`;
      sendContactRequestEmail(m?.email ?? "", recipient.name, sender.name, body.subject, dashUrl).catch(() => {});
    }

    return c.json(created, 201);
  })

  .get("/", requireAuth, requireOrg, zValidator("query", listQuery), async (c) => {
    const q = c.req.valid("query");
    const organizationId = c.get("organizationId");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(eq(entity.organizationId, organizationId))
      .limit(1);
    if (!ent) throw forbidden("Aucune entité liée à votre organisation.");

    const conds = [eq(contactRequest.recipientEntityId, ent.id)];
    if (q.entityId) conds.push(eq(contactRequest.recipientEntityId, q.entityId));
    if (q.status) conds.push(eq(contactRequest.status, q.status));

    const offset = (q.page - 1) * PAGE;
    const [rows, totalRow] = await Promise.all([
      db
        .select()
        .from(contactRequest)
        .where(and(...conds))
        .orderBy(asc(contactRequest.createdAt))
        .limit(PAGE)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(contactRequest)
        .where(and(...conds)),
    ]);

    const total = totalRow[0]?.count ?? 0;
    return c.json({
      data: rows,
      meta: { total, page: q.page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  .patch("/:id", requireAuth, requireOrg, zValidator("json", patchSchema), async (c) => {
    const body = c.req.valid("json");
    const organizationId = c.get("organizationId");
    const user = c.get("user");

    const [existing] = await db
      .select()
      .from(contactRequest)
      .where(eq(contactRequest.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Demande de contact introuvable.");
    if (existing.status !== "pending") throw badRequest("Demande déjà traitée.");

    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(and(eq(entity.id, existing.recipientEntityId), eq(entity.organizationId, organizationId)))
      .limit(1);
    if (!ent) throw forbidden("Vous ne gérez pas cette entité.");

    await db
      .update(contactRequest)
      .set({
        status: body.status,
        rejectionReason: body.status === "rejected" ? (body.rejectionReason ?? null) : null,
        reviewedBy: user.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(contactRequest.id, existing.id));

    return c.json({ status: body.status });
  });
