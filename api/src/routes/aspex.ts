/**
 * Routes ASPEX (F-ASPEX) — contacts, matchmaking, campaigns, labs, presentations.
 *
 *   GET/POST   /aspx/contacts            contacts entre entités
 *   PATCH      /aspx/contacts/:id        mettre à jour le statut
 *   GET/POST   /aspx/matchmaking         sessions de matchmaking
 *   POST       /aspx/matchmaking/:id/register  inscription
 *   GET/POST   /aspx/campaigns           campagnes email
 *   POST       /aspx/campaigns/:id/send  envoyer une campagne
 *   GET/POST   /aspx/labs                labs d'innovation
 *   POST       /aspx/labs/:id/register   inscription
 *   GET/POST   /aspx/presentations       présentations
 */
import { zValidator } from "@hono/zod-validator";
import { and, eq, sql, desc, or } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import {
  apexContact,
  apexMatchmaking,
  apexMatchmakingParticipant,
  apexCampaign,
  apexLab,
  apexLabParticipant,
  apexPresentation,
  entity,
} from "../db/schema/business";
import {
  apexContactType,
  apexContactStatus,
  apexMatchmakingStatus,
  apexCampaignStatus,
  apexLabStatus,
  apexParticipantStatus,
  apexParticipantRole,
  apexPresentationStatus,
} from "../db/schema/enums";
import { notFound, badRequest, forbidden } from "../lib/errors";
import { newId } from "../lib/ids";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requireOrg, type OrgVars } from "../middleware/require-org";
import type { SessionVars } from "../middleware/session";

const PAGE = 20;

const contactSchema = z.object({
  targetEntityId: z.string().min(1),
  type: z.enum(apexContactType.enumValues),
  subject: z.string().min(3).max(255),
  notes: z.string().max(2000).optional(),
});

const matchmakingSchema = z.object({
  title: z.string().min(3).max(255),
  description: z.string().max(2000).optional(),
  date: z.string().datetime(),
  location: z.string().min(1).max(255),
  maxParticipants: z.number().int().min(2).optional(),
});

const campaignSchema = z.object({
  title: z.string().min(3).max(255),
  subject: z.string().min(3).max(255),
  content: z.string().min(10).max(10000),
  targetType: z.enum(apexCampaignTarget.enumValues),
  targetEntityIds: z.array(z.string()).default([]),
});

const labSchema = z.object({
  title: z.string().min(3).max(255),
  description: z.string().max(2000).optional(),
  date: z.string().datetime(),
  location: z.string().min(1).max(255),
  maxProjects: z.number().int().min(1).optional(),
  maxInvestors: z.number().int().min(1).optional(),
});

const presentationSchema = z.object({
  title: z.string().min(3).max(255),
  entityId: z.string().min(1),
  projectId: z.string().optional(),
  date: z.string().datetime(),
  audience: z.string().min(1).max(255),
});

import { apexCampaignTarget } from "../db/schema/enums";

async function requireEntity(c: { get: (key: string) => unknown }) {
  const orgId = (c.get("organizationId") as string);
  const [ent] = await db
    .select({ id: entity.id })
    .from(entity)
    .where(eq(entity.organizationId, orgId))
    .limit(1);
  if (!ent) throw forbidden("Aucune entité liée à votre organisation.");
  return ent;
}

export const aspexRoutes = new Hono<{ Variables: SessionVars & AuthedVars & OrgVars }>()
  .use(requireAuth)
  .use(requireOrg)

  // ─── CONTACTS ───────────────────────────────
  .get("/contacts", async (c) => {
    const ent = await requireEntity(c);
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;
    const [rows, totalRow] = await Promise.all([
      db.select().from(apexContact)
        .where(or(eq(apexContact.sourceEntityId, ent.id), eq(apexContact.targetEntityId, ent.id)))
        .orderBy(desc(apexContact.createdAt))
        .limit(PAGE).offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(apexContact)
        .where(or(eq(apexContact.sourceEntityId, ent.id), eq(apexContact.targetEntityId, ent.id))),
    ]);
    const total = totalRow[0]?.count ?? 0;
    return c.json({ data: rows, meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) } });
  })

  .post("/contacts", zValidator("json", contactSchema), async (c) => {
    const ent = await requireEntity(c);
    const body = c.req.valid("json");
    const [target] = await db.select({ id: entity.id }).from(entity).where(eq(entity.id, body.targetEntityId)).limit(1);
    if (!target) throw notFound("Entité destinataire introuvable.");
    const [created] = await db.insert(apexContact).values({
      id: newId("entity"),
      sourceEntityId: ent.id,
      targetEntityId: body.targetEntityId,
      type: body.type,
      subject: body.subject,
      notes: body.notes ?? null,
      status: "pending",
    }).returning();
    return c.json(created, 201);
  })

  .patch("/contacts/:id", zValidator("json", z.object({
    status: z.enum(apexContactStatus.enumValues).optional(),
    notes: z.string().max(2000).optional(),
  })), async (c) => {
    const body = c.req.valid("json");
    const ent = await requireEntity(c);
    const [existing] = await db.select({ id: apexContact.id }).from(apexContact)
      .where(and(eq(apexContact.id, c.req.param("id")),
        or(eq(apexContact.sourceEntityId, ent.id), eq(apexContact.targetEntityId, ent.id))))
      .limit(1);
    if (!existing) throw notFound("Contact introuvable.");
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (body.status) updates.status = body.status;
    if (body.notes !== undefined) updates.notes = body.notes;
    if (body.status === "completed") updates.lastContactAt = new Date();
    const [updated] = await db.update(apexContact).set(updates).where(eq(apexContact.id, existing.id)).returning();
    return c.json(updated);
  })

  // ─── MATCHMAKING ─────────────────────────────
  .get("/matchmaking", async (c) => {
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;
    const [rows, totalRow] = await Promise.all([
      db.select().from(apexMatchmaking).orderBy(desc(apexMatchmaking.date)).limit(PAGE).offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(apexMatchmaking),
    ]);
    const total = totalRow[0]?.count ?? 0;
    return c.json({ data: rows, meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) } });
  })

  .post("/matchmaking", zValidator("json", matchmakingSchema), async (c) => {
    const body = c.req.valid("json");
    const [created] = await db.insert(apexMatchmaking).values({
      id: newId("entity"),
      title: body.title,
      description: body.description ?? null,
      date: new Date(body.date),
      location: body.location,
      maxParticipants: body.maxParticipants ?? null,
      status: "planned",
    }).returning();
    return c.json(created, 201);
  })

  .post("/matchmaking/:id/register", async (c) => {
    const ent = await requireEntity(c);
    const [session] = await db.select({ id: apexMatchmaking.id, maxParticipants: apexMatchmaking.maxParticipants })
      .from(apexMatchmaking).where(eq(apexMatchmaking.id, c.req.param("id"))).limit(1);
    if (!session) throw notFound("Session de matchmaking introuvable.");

    if (session.maxParticipants) {
      const [cnt] = await db.select({ count: sql<number>`count(*)::int` })
        .from(apexMatchmakingParticipant)
        .where(eq(apexMatchmakingParticipant.matchmakingId, session.id));
      if ((cnt?.count ?? 0) >= session.maxParticipants) throw badRequest("Session complète.");
    }

    const [existing] = await db.select({ id: apexMatchmakingParticipant.id })
      .from(apexMatchmakingParticipant)
      .where(and(eq(apexMatchmakingParticipant.matchmakingId, session.id), eq(apexMatchmakingParticipant.entityId, ent.id)))
      .limit(1);
    if (existing) throw badRequest("Déjà inscrit.");

    const [p] = await db.insert(apexMatchmakingParticipant).values({
      id: newId("entity"),
      matchmakingId: session.id,
      entityId: ent.id,
      status: "registered",
    }).returning();
    return c.json(p, 201);
  })

  // ─── CAMPAIGNS ────────────────────────────────
  .get("/campaigns", async (c) => {
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;
    const [rows, totalRow] = await Promise.all([
      db.select().from(apexCampaign).orderBy(desc(apexCampaign.createdAt)).limit(PAGE).offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(apexCampaign),
    ]);
    const total = totalRow[0]?.count ?? 0;
    return c.json({ data: rows, meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) } });
  })

  .post("/campaigns", zValidator("json", campaignSchema), async (c) => {
    const body = c.req.valid("json");
    const [created] = await db.insert(apexCampaign).values({
      id: newId("entity"),
      title: body.title,
      subject: body.subject,
      content: body.content,
      targetType: body.targetType,
      targetEntityIds: body.targetEntityIds,
      status: "draft",
    }).returning();
    return c.json(created, 201);
  })

  .post("/campaigns/:id/send", requireAuth, async (c) => {
    const [campaign] = await db.select({ id: apexCampaign.id, status: apexCampaign.status })
      .from(apexCampaign).where(eq(apexCampaign.id, c.req.param("id"))).limit(1);
    if (!campaign) throw notFound("Campagne introuvable.");
    if (campaign.status !== "draft") throw badRequest("Campagne déjà envoyée.");
    await db.update(apexCampaign).set({ status: "sent", sentAt: new Date(), updatedAt: new Date() })
      .where(eq(apexCampaign.id, campaign.id));
    return c.json({ ok: true, status: "sent" });
  })

  // ─── LABS ─────────────────────────────────────
  .get("/labs", async (c) => {
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;
    const [rows, totalRow] = await Promise.all([
      db.select().from(apexLab).orderBy(desc(apexLab.date)).limit(PAGE).offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(apexLab),
    ]);
    const total = totalRow[0]?.count ?? 0;
    return c.json({ data: rows, meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) } });
  })

  .post("/labs", zValidator("json", labSchema), async (c) => {
    const body = c.req.valid("json");
    const [created] = await db.insert(apexLab).values({
      id: newId("entity"),
      title: body.title,
      description: body.description ?? null,
      date: new Date(body.date),
      location: body.location,
      maxProjects: body.maxProjects ?? null,
      maxInvestors: body.maxInvestors ?? null,
      status: "planned",
    }).returning();
    return c.json(created, 201);
  })

  .post("/labs/:id/register", zValidator("json", z.object({ role: z.enum(apexParticipantRole.enumValues) })), async (c) => {
    const ent = await requireEntity(c);
    const body = c.req.valid("json");
    const [lab] = await db.select({ id: apexLab.id }).from(apexLab).where(eq(apexLab.id, c.req.param("id"))).limit(1);
    if (!lab) throw notFound("Lab introuvable.");
    const [existing] = await db.select({ id: apexLabParticipant.id }).from(apexLabParticipant)
      .where(and(eq(apexLabParticipant.labId, lab.id), eq(apexLabParticipant.entityId, ent.id))).limit(1);
    if (existing) throw badRequest("Déjà inscrit.");
    const [p] = await db.insert(apexLabParticipant).values({
      id: newId("entity"),
      labId: lab.id,
      entityId: ent.id,
      role: body.role,
      status: "registered",
    }).returning();
    return c.json(p, 201);
  })

  // ─── PRESENTATIONS ────────────────────────────
  .get("/presentations", async (c) => {
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;
    const [rows, totalRow] = await Promise.all([
      db.select().from(apexPresentation).orderBy(desc(apexPresentation.date)).limit(PAGE).offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(apexPresentation),
    ]);
    const total = totalRow[0]?.count ?? 0;
    return c.json({ data: rows, meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) } });
  })

  .post("/presentations", zValidator("json", presentationSchema), async (c) => {
    const body = c.req.valid("json");
    const [created] = await db.insert(apexPresentation).values({
      id: newId("entity"),
      title: body.title,
      entityId: body.entityId,
      projectId: body.projectId ?? null,
      date: new Date(body.date),
      audience: body.audience,
      status: "planned",
    }).returning();
    return c.json(created, 201);
  });
