/**
 * Demandes d'inscription d'organisation (org-first).
 *
 *   POST   /entity-requests              soumission publique (type register)
 *   GET    /entity-requests/pending      file admin (moderator+)
 *   POST   /entity-requests/:id/approve  crée entity + user + org + member
 *   POST   /entity-requests/:id/reject   rejet motivé
 */
import { randomUUID } from "node:crypto";
import { zValidator } from "@hono/zod-validator";
import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { auth } from "../auth";
import { db } from "../db";
import { entity, entityRequest, auditLog } from "../db/schema/business";
import { member, organization, user } from "../db/schema/auth";
import {
  entityType as entityTypeEnum,
  sector as sectorEnum,
} from "../db/schema/enums";
import { env } from "../env";
import { conflict, notFound } from "../lib/errors";
import { enqueueEmail } from "../lib/enqueue-email";
import { newId } from "../lib/ids";
import { ensureUniqueSlug } from "../lib/slug";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requirePlatformRole } from "../middleware/require-platform";
import type { SessionVars } from "../middleware/session";

const submitSchema = z.object({
  name: z.string().min(2).max(200),
  email: z.string().email().max(200),
  country: z.string().length(2).optional(),
  entityType: z.enum(entityTypeEnum.enumValues),
  sectors: z.array(z.enum(sectorEnum.enumValues)).max(8).default([]),
  fullName: z.string().min(2).max(120),
  contactRole: z.string().max(120).optional(),
  justification: z.string().min(100).max(2000),
  documentUrl: z.string().url(),
  logoUrl: z.string().url(),
  bannerUrl: z.string().url(),
});

const rejectSchema = z.object({ reason: z.string().min(3).max(500) });

const frontendBase =
  env.FRONTEND_URL ?? env.ALLOWED_ORIGINS[0] ?? "http://localhost:5173";

export const entityRequestsRoutes = new Hono<{
  Variables: SessionVars & AuthedVars;
}>()

  .post("/", zValidator("json", submitSchema), async (c) => {
    const body = c.req.valid("json");
    const email = body.email.toLowerCase().trim();

    // Une seule demande register pending par email.
    const [existing] = await db
      .select({ id: entityRequest.id })
      .from(entityRequest)
      .where(
        and(
          eq(entityRequest.email, email),
          eq(entityRequest.type, "register"),
          eq(entityRequest.status, "pending"),
        ),
      )
      .limit(1);
    if (existing)
      throw conflict("Une demande d'inscription est déjà en cours pour cet email.");

    const row = await db.transaction(async (tx) => {
      const rows = await tx
        .insert(entityRequest)
        .values({
          id: newId("entityRequest"),
          type: "register",
          name: body.name.trim(),
          email,
          country: body.country?.toUpperCase() ?? null,
          entityType: body.entityType,
          sectors: body.sectors,
          fullName: body.fullName.trim(),
          contactRole: body.contactRole?.trim() || null,
          justification: body.justification.trim(),
          documentUrl: body.documentUrl,
          logoUrl: body.logoUrl,
          bannerUrl: body.bannerUrl,
          status: "pending",
        })
        .returning({ id: entityRequest.id });
      const inserted = rows[0];

      await enqueueEmail(tx, "email.register_received", {
        to: email,
        orgName: body.name.trim(),
        requestId: inserted!.id,
      });

      return inserted!;
    });

    return c.json({ id: row!.id, status: "pending" }, 201);
  })

  .get(
    "/pending",
    requireAuth,
    requirePlatformRole("reviewer", "moderator", "admin", "asa"),
    async (c) => {
      const rows = await db
        .select({
          id: entityRequest.id,
          type: entityRequest.type,
          name: entityRequest.name,
          email: entityRequest.email,
          country: entityRequest.country,
          entityType: entityRequest.entityType,
          sectors: entityRequest.sectors,
          fullName: entityRequest.fullName,
          contactRole: entityRequest.contactRole,
          justification: entityRequest.justification,
          documentUrl: entityRequest.documentUrl,
          logoUrl: entityRequest.logoUrl,
          bannerUrl: entityRequest.bannerUrl,
          createdAt: entityRequest.createdAt,
        })
        .from(entityRequest)
        .where(
          and(
            eq(entityRequest.status, "pending"),
            eq(entityRequest.type, "register"),
          ),
        )
        .orderBy(desc(entityRequest.createdAt));
      return c.json(rows);
    },
  )

  .post(
    "/:id/approve",
    requireAuth,
    requirePlatformRole("reviewer", "admin", "asa"),
    async (c) => {
      const reviewer = c.get("user");
      const id = c.req.param("id");

      const result = await db.transaction(async (tx) => {
        const [req] = await tx
          .select()
          .from(entityRequest)
          .where(eq(entityRequest.id, id))
          .limit(1);
        if (!req || req.status !== "pending" || req.type !== "register")
          throw notFound("Demande introuvable ou déjà traitée.");

        const slug = await ensureUniqueSlug(req.name, async (candidate) => {
          const [hit] = await tx
            .select({ id: entity.id })
            .from(entity)
            .where(eq(entity.slug, candidate))
            .limit(1);
          return !!hit;
        });

        const entityId = newId("entity");
        await tx.insert(entity).values({
          id: entityId,
          slug,
          name: req.name,
          country: req.country ?? "XX",
          type: req.entityType ?? "private_company",
          sectors: req.sectors,
          contactEmail: req.email,
          logoUrl: req.logoUrl,
          bannerUrl: req.bannerUrl,
          verified: false,
          asaCertified: false,
        });

        // User owner : réutilise le compte s'il existe, sinon provisionne.
        let [owner] = await tx
          .select({ id: user.id, email: user.email })
          .from(user)
          .where(eq(user.email, req.email))
          .limit(1);

        let createdUser = false;
        if (!owner) {
          const userId = randomUUID();
          const now = new Date();
          await tx.insert(user).values({
            id: userId,
            name: req.fullName,
            email: req.email,
            emailVerified: true,
            createdAt: now,
            updatedAt: now,
            role: "member",
            country: req.country,
          });
          owner = { id: userId, email: req.email };
          createdUser = true;
        }

        // Une seule org gérée par user en V1 (aligné claim).
        const [alreadyMember] = await tx
          .select({ id: member.id })
          .from(member)
          .where(eq(member.userId, owner.id))
          .limit(1);
        if (alreadyMember)
          throw conflict("Cet utilisateur administre déjà une organisation.");

        const orgId = randomUUID();
        await tx.insert(organization).values({
          id: orgId,
          name: req.name,
          slug,
          entityId,
          plan: "free",
          createdAt: new Date(),
        });
        await tx.insert(member).values({
          id: randomUUID(),
          organizationId: orgId,
          userId: owner.id,
          role: "entity_owner",
          createdAt: new Date(),
        });
        await tx
          .update(entity)
          .set({ organizationId: orgId, updatedAt: new Date() })
          .where(eq(entity.id, entityId));

        await tx
          .update(entityRequest)
          .set({
            status: "approved",
            entityId,
            reviewedBy: reviewer.id,
            reviewedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(entityRequest.id, id));

        await tx.insert(auditLog).values({
          id: newId("auditLog"),
          userId: reviewer.id,
          action: "entity_request.approve",
          targetType: "entity_request",
          targetId: id,
          changes: { entityId, orgId, userId: owner.id },
        });

        return {
          email: owner.email,
          entityName: req.name,
          slug,
          createdUser,
          fullName: req.fullName,
        };
      });

      const signInUrl = `${frontendBase}/auth/signin`;
      const dashboardUrl = `${frontendBase}/entity-admin/${result.slug}`;

      // Magic link pour activer la session (user déjà créé → disableSignUp OK).
      try {
        await auth.api.signInMagicLink({
          body: {
            email: result.email,
            callbackURL: dashboardUrl,
          },
          headers: c.req.raw.headers,
        });
      } catch (err) {
        console.error("[entity-requests] magic link après approve :", err);
      }

      // Enqueue email (best-effort, hors transaction métier).
      await db.transaction(async (tx) => {
        await enqueueEmail(tx, "email.register_approved", {
          to: result.email,
          orgName: result.entityName,
          signInUrl,
          dashboardUrl,
        });
      });

      return c.json({
        status: "approved",
        slug: result.slug,
        createdUser: result.createdUser,
      });
    },
  )

  .post(
    "/:id/reject",
    requireAuth,
    requirePlatformRole("reviewer", "admin", "asa"),
    zValidator("json", rejectSchema),
    async (c) => {
      const reviewer = c.get("user");
      const id = c.req.param("id");
      const { reason } = c.req.valid("json");

      const result = await db.transaction(async (tx) => {
        const [req] = await tx
          .update(entityRequest)
          .set({
            status: "rejected",
            rejectionReason: reason,
            reviewedBy: reviewer.id,
            reviewedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(entityRequest.id, id),
              eq(entityRequest.status, "pending"),
              eq(entityRequest.type, "register"),
            ),
          )
          .returning({
            id: entityRequest.id,
            email: entityRequest.email,
            name: entityRequest.name,
          });
        if (!req) throw notFound("Demande introuvable ou déjà traitée.");

        await tx.insert(auditLog).values({
          id: newId("auditLog"),
          userId: reviewer.id,
          action: "entity_request.reject",
          targetType: "entity_request",
          targetId: id,
          changes: { reason },
        });

        await enqueueEmail(tx, "email.register_rejected", {
          to: req.email,
          orgName: req.name,
          reason,
        });

        return req;
      });

      return c.json({ status: "rejected" });
    },
  );
