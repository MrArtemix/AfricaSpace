/**
 * Workflow de revendication de fiche (F-ANN-04).
 *
 *   POST   /claims               soumission (Membre+)
 *   GET    /claims/mine          mes demandes
 *   GET    /claims/pending       file d'attente (admin/asa)
 *   POST   /claims/:id/approve   approbation → crée l'org + le membre owner
 *   POST   /claims/:id/reject    rejet motivé
 *
 * Règles : RM-ANN-16 (un seul claim pending/approved par entité),
 * RM-ANN-20 (un utilisateur ne gère qu'une entité en V1).
 */
import { randomUUID } from "node:crypto";
import { zValidator } from "@hono/zod-validator";
import { and, desc, eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import { entity, entityClaim } from "../db/schema/business";
import { member, organization, user } from "../db/schema/auth";
import { conflict, notFound } from "../lib/errors";
import { enqueueEmail } from "../lib/enqueue-email";
import { newId } from "../lib/ids";
import { notify } from "../lib/notify";
import { env } from "../env";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requirePlatformRole } from "../middleware/require-platform";

const submitSchema = z.object({
  slug: z.string().min(1),
  fullName: z.string().min(2).max(120),
  contactRole: z.string().max(120).optional(),
  justification: z.string().min(100).max(1000),
  documentUrl: z.string().url().optional(),
});

const rejectSchema = z.object({ reason: z.string().min(3).max(500) });

export const claimsRoutes = new Hono<{ Variables: AuthedVars }>()
  .use(requireAuth)

  .post("/", zValidator("json", submitSchema), async (c) => {
    const user = c.get("user");
    const body = c.req.valid("json");

    const [target] = await db
      .select({ id: entity.id, name: entity.name })
      .from(entity)
      .where(eq(entity.slug, body.slug))
      .limit(1);
    if (!target) throw notFound("Entité introuvable.");

    // RM-ANN-16 : un seul claim actif (pending) par entité.
    const [pendingClaim] = await db
      .select({ id: entityClaim.id })
      .from(entityClaim)
      .where(
        and(
          eq(entityClaim.entityId, target.id),
          eq(entityClaim.status, "pending"),
        ),
      )
      .limit(1);
    if (pendingClaim)
      throw conflict("Une demande est déjà en cours pour cette entité.");

    const [approvedClaim] = await db
      .select({ id: entityClaim.id })
      .from(entityClaim)
      .where(
        and(
          eq(entityClaim.entityId, target.id),
          eq(entityClaim.status, "approved"),
        ),
      )
      .limit(1);
    if (approvedClaim)
      throw conflict("Cette entité a déjà été revendiquée.");

    // RM-ANN-20 : une seule niche par utilisateur en V1.
    const [alreadyManager] = await db
      .select({ id: member.id })
      .from(member)
      .where(eq(member.userId, user.id))
      .limit(1);
    if (alreadyManager)
      throw conflict("Vous administrez déjà une entité (limite V1 : 1 niche).");

    const claim = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(entityClaim)
        .values({
          id: newId("claim"),
          entityId: target.id,
          userId: user.id,
          status: "pending",
          fullName: body.fullName,
          contactRole: body.contactRole ?? null,
          justification: body.justification,
          documentUrl: body.documentUrl ?? null,
        })
        .returning({ id: entityClaim.id });

      await enqueueEmail(tx, "email.claim_received", {
        to: user.email,
        entityName: target.name,
        claimId: inserted!.id,
      });

      return inserted!;
    });

    return c.json({ id: claim!.id, status: "pending" }, 201);
  })

  .get("/mine", async (c) => {
    const user = c.get("user");
    const rows = await db
      .select()
      .from(entityClaim)
      .where(eq(entityClaim.userId, user.id))
      .orderBy(desc(entityClaim.createdAt));
    return c.json(rows);
  })

  .get("/pending", requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const rows = await db
      .select({
        id: entityClaim.id,
        entityId: entityClaim.entityId,
        entityName: entity.name,
        entitySlug: entity.slug,
        userId: entityClaim.userId,
        fullName: entityClaim.fullName,
        contactRole: entityClaim.contactRole,
        justification: entityClaim.justification,
        documentUrl: entityClaim.documentUrl,
        createdAt: entityClaim.createdAt,
      })
      .from(entityClaim)
      .innerJoin(entity, eq(entity.id, entityClaim.entityId))
      .where(eq(entityClaim.status, "pending"))
      .orderBy(desc(entityClaim.createdAt));
    return c.json(rows);
  })

  .post("/:id/approve", requirePlatformRole("admin", "asa"), async (c) => {
    const reviewer = c.get("user");
    const id = c.req.param("id");

    const result = await db.transaction(async (tx) => {
      const [claim] = await tx
        .select()
        .from(entityClaim)
        .where(eq(entityClaim.id, id))
        .limit(1);
      if (!claim || claim.status !== "pending")
        throw notFound("Demande introuvable ou déjà traitée.");

      const [ent] = await tx
        .select({ name: entity.name, slug: entity.slug })
        .from(entity)
        .where(eq(entity.id, claim.entityId))
        .limit(1);
      if (!ent) throw notFound("Entité introuvable.");

      const [owner] = await tx
        .select({ email: user.email })
        .from(user)
        .where(eq(user.id, claim.userId))
        .limit(1);

      // Crée l'organisation (= entité revendiquée) + le membre owner.
      const orgId = randomUUID();
      await tx.insert(organization).values({
        id: orgId,
        name: ent.name,
        slug: ent.slug,
        entityId: claim.entityId,
        createdAt: new Date(),
      });
      await tx.insert(member).values({
        id: randomUUID(),
        organizationId: orgId,
        userId: claim.userId,
        role: "entity_manager",
        createdAt: new Date(),
      });
      await tx
        .update(entity)
        .set({ organizationId: orgId, updatedAt: new Date() })
        .where(eq(entity.id, claim.entityId));
      await tx
        .update(entityClaim)
        .set({
          status: "approved",
          reviewedBy: reviewer.id,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(entityClaim.id, id));

      if (owner) {
        const dashboardUrl = `${env.FRONTEND_URL ?? ""}/dashboard`;
        await enqueueEmail(tx, "email.claim_approved", {
          to: owner.email,
          entityName: ent.name,
          dashboardUrl,
        });
      }

      return { userId: claim.userId, entityName: ent.name };
    });

    await notify({
      userId: result.userId,
      type: "claim_approved",
      title: `Revendication approuvée : ${result.entityName}`,
      body: "Vous gérez désormais cette fiche. Personnalisez votre niche depuis votre tableau de bord.",
      url: "/dashboard",
    });

    return c.json({ status: "approved" });
  })

  .post(
    "/:id/reject",
    requirePlatformRole("admin", "asa"),
    zValidator("json", rejectSchema),
    async (c) => {
      const reviewer = c.get("user");
      const id = c.req.param("id");
      const { reason } = c.req.valid("json");

      const result = await db.transaction(async (tx) => {
        const [claim] = await tx
          .update(entityClaim)
          .set({
            status: "rejected",
            rejectionReason: reason,
            reviewedBy: reviewer.id,
            reviewedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(and(eq(entityClaim.id, id), eq(entityClaim.status, "pending")))
          .returning({ id: entityClaim.id, userId: entityClaim.userId });
        if (!claim) throw notFound("Demande introuvable ou déjà traitée.");

        const [owner] = await tx
          .select({ email: user.email, entityName: entity.name })
          .from(user)
          .innerJoin(entityClaim, eq(entityClaim.userId, user.id))
          .innerJoin(entity, eq(entity.id, entityClaim.entityId))
          .where(eq(entityClaim.id, id))
          .limit(1);

        if (owner) {
          await enqueueEmail(tx, "email.claim_rejected", {
            to: owner.email,
            entityName: owner.entityName,
            reason,
          });
        }

        return claim;
      });

      await notify({
        userId: result.userId,
        type: "claim_rejected",
        title: "Votre demande de revendication a été examinée",
        body: reason,
      });
      return c.json({ status: "rejected" });
    },
  );
