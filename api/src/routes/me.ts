/**
 * `GET /me` — profil de l'utilisateur courant, sa session, son rôle plateforme
 * et son organisation active. Renvoie 401 si non authentifié.
 * `GET /me/export` — export JSON de toutes les données utilisateur (GDPR F-AUTH-06).
 * `POST /me/delete` — demande de suppression de compte (GDPR F-AUTH-05).
 */
import { Hono } from "hono";
import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { user, member, organization, session as sessionTable } from "../db/schema/auth";
import {
  contactRequest,
  entity,
  event,
  auditLog,
  entityFollower,
  nicheVersion,
} from "../db/schema/business";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { badRequest } from "../lib/errors";

export const meRoutes = new Hono<{ Variables: AuthedVars }>()
  .use(requireAuth)
  .get("/", (c) => {
    const user = c.get("user");
    const session = c.get("session");
    return c.json({
      user,
      session,
      role: (user as { role?: string }).role ?? "member",
      activeOrganizationId:
        (session as { activeOrganizationId?: string | null })
          .activeOrganizationId ?? null,
    });
  })

  .get("/export", async (c) => {
    const userId = c.get("user").id;
    const [u] = await db
      .select({ id: user.id, name: user.name, email: user.email, role: user.role, country: user.country, interests: user.interests, locale: user.locale, createdAt: user.createdAt })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);
    if (!u) throw badRequest("Utilisateur introuvable.");

    const [memberships, followers, sentContacts, eventsCreated, auditEntries] = await Promise.all([
      db.select({ organizationId: member.organizationId, role: member.role }).from(member).where(eq(member.userId, userId)),
      db.select({ entityId: entityFollower.entityId }).from(entityFollower).where(eq(entityFollower.userId, userId)),
      db.select({ id: contactRequest.id, subject: contactRequest.subject, status: contactRequest.status }).from(contactRequest).where(eq(contactRequest.senderId, userId)),
      db.select({ id: event.id, title: event.title }).from(event).where(eq(event.createdBy, userId)),
      db.select({ action: auditLog.action, targetType: auditLog.targetType, targetId: auditLog.targetId, createdAt: auditLog.createdAt }).from(auditLog).where(eq(auditLog.userId, userId)).limit(100),
    ]);

    return c.json({
      profile: u,
      memberships,
      followers,
      contactRequests: sentContacts,
      eventsCreated,
      auditLog: auditEntries,
      exportedAt: new Date().toISOString(),
    });
  })

  .post("/delete", async (c) => {
    const userId = c.get("user").id;
    const [u] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId)).limit(1);
    if (!u) throw badRequest("Utilisateur introuvable.");
    if (u.role === "asa") throw badRequest("Le compte ASA ne peut pas être supprimé.");

    await db.delete(sessionTable).where(eq(sessionTable.userId, userId));
    await db.delete(member).where(eq(member.userId, userId));
    await db.delete(entityFollower).where(eq(entityFollower.userId, userId));
    await db.delete(user).where(eq(user.id, userId));

    return c.json({ ok: true, message: "Compte supprimé." });
  });
