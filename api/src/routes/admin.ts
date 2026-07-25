/**
 * Routes admin (F-ADMIN).
 *
 *   GET    /admin/stats                   stats globales (admin+)
 *   GET    /admin/users                   liste utilisateurs (admin+)
 *   GET    /admin/users/:id               détail utilisateur (admin+)
 *   PUT    /admin/users/:id/role          changement de rôle (admin+)
 *   PUT    /admin/users/:id/ban           bannir un utilisateur (admin+)
 *   PUT    /admin/users/:id/unban         débannir un utilisateur (admin+)
 *   GET    /admin/entities                liste entités (admin+)
 *   GET    /admin/entities/:id            détail entité (admin+)
 *   GET    /admin/entities/:id/activity   activité entité (admin+)
 *   PUT    /admin/entities/:id/verify     vérifier/retirer vérif (admin+)
 *   PUT    /admin/entities/:id/certify    certifier/décertifier (asa uniquement)
 *   PUT    /admin/entities/:id/plan       changer le plan (admin+)
 *   PUT    /admin/entities/:id/status     suspendre/archiver (admin+)
 */
import { zValidator } from "@hono/zod-validator";
import { and, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import {
  auditLog,
  contactRequest,
  contentReport,
  discovery,
  entity,
  entityFollower,
  entityRequest,
  event,
  mission,
  program,
  publication,
  teamMember,
} from "../db/schema/business";
import { user, organization, member, session } from "../db/schema/auth";
import { notFound, badRequest } from "../lib/errors";
import { env } from "../env";
import { sendEntityVerifiedEmail, sendEntityCertifiedEmail } from "../lib/mailer";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { requirePlatformRole, requireMfa } from "../middleware/require-platform";
import type { SessionVars } from "../middleware/session";

const PAGE = 50;

const roleSchema = z.object({
  role: z.enum(["member", "reviewer", "moderator", "admin", "asa"]),
});

const planSchema = z.object({
  plan: z.enum(["free", "premium", "institutional"]),
});

export const adminRoutes = new Hono<{ Variables: SessionVars & AuthedVars }>()

  // ─── STATS GLOBALES ──────────────────────────────────────────

  .get("/stats", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const [
      entityCount,
      userCount,
      eventCount,
      pendingClaims,
      pendingEvents,
      pubCount,
      discoveryCount,
      programCount,
      followerCount,
      pendingContactRequests,
      verifiedEntityCount,
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(entity),
      db.select({ count: sql<number>`count(*)::int` }).from(user),
      db.select({ count: sql<number>`count(*)::int` }).from(event),
      db.select({ count: sql<number>`count(*)::int` }).from(entityRequest).where(eq(entityRequest.status, "pending")),
      db.select({ count: sql<number>`count(*)::int` }).from(event).where(eq(event.status, "pending")),
      db.select({ count: sql<number>`count(*)::int` }).from(publication),
      db.select({ count: sql<number>`count(*)::int` }).from(discovery),
      db.select({ count: sql<number>`count(*)::int` }).from(program),
      db.select({ count: sql<number>`count(*)::int` }).from(entityFollower),
      db.select({ count: sql<number>`count(*)::int` }).from(contactRequest).where(eq(contactRequest.status, "pending")),
      db.select({ count: sql<number>`count(*)::int` }).from(entity).where(eq(entity.verified, true)),
    ]);

    return c.json({
      entities: entityCount[0]?.count ?? 0,
      users: userCount[0]?.count ?? 0,
      events: eventCount[0]?.count ?? 0,
      pendingClaims: pendingClaims[0]?.count ?? 0,
      pendingEvents: pendingEvents[0]?.count ?? 0,
      publications: pubCount[0]?.count ?? 0,
      discoveries: discoveryCount[0]?.count ?? 0,
      programs: programCount[0]?.count ?? 0,
      followers: followerCount[0]?.count ?? 0,
      pendingContactRequests: pendingContactRequests[0]?.count ?? 0,
      verifiedEntities: verifiedEntityCount[0]?.count ?? 0,
      totalPending: (pendingClaims[0]?.count ?? 0) + (pendingEvents[0]?.count ?? 0) + (pendingContactRequests[0]?.count ?? 0),
    });
  })

  // ─── USERS ──────────────────────────────────────────────────

  .get("/users", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const role = c.req.query("role");
    const search = c.req.query("search");
    const status = c.req.query("status"); // "active" | "banned"
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;

    const conds = [];
    if (role) conds.push(eq(user.role, role));
    if (status === "active") conds.push(sql`${user.banned} = false OR ${user.banned} IS NULL`);
    if (status === "banned") conds.push(eq(user.banned, true));
    if (search) {
      conds.push(
        sql`(${user.name} ILIKE ${"%" + search + "%"} OR ${user.email} ILIKE ${"%" + search + "%"})`
      );
    }

    const where = conds.length ? and(...conds) : undefined;

    const [rows, totalRow] = await Promise.all([
      db
        .select({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          banned: user.banned,
          createdAt: user.createdAt,
        })
        .from(user)
        .where(where)
        .orderBy(desc(user.createdAt))
        .limit(PAGE)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(user)
        .where(where),
    ]);

    // Fetch org membership for each user
    const userIds = rows.map((r) => r.id);
    const memberships = userIds.length
      ? await db
          .select({
            userId: member.userId,
            organizationId: member.organizationId,
            orgName: organization.name,
          })
          .from(member)
          .innerJoin(organization, eq(organization.id, member.organizationId))
          .where(sql`${member.userId} = ANY(${userIds})`)
      : [];

    const membershipByUser = new Map<string, { organizationId: string; orgName: string }>();
    for (const m of memberships) {
      if (!membershipByUser.has(m.userId)) {
        membershipByUser.set(m.userId, { organizationId: m.organizationId, orgName: m.orgName });
      }
    }

    const enriched = rows.map((r) => ({
      ...r,
      organization: membershipByUser.get(r.id) ?? null,
    }));

    const total = totalRow[0]?.count ?? 0;
    return c.json({
      data: enriched,
      meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  .get("/users/:id", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const targetId = c.req.param("id");

    const [found] = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        banned: user.banned,
        banReason: user.banReason,
        banExpires: user.banExpires,
        twoFactorEnabled: user.twoFactorEnabled,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })
      .from(user)
      .where(eq(user.id, targetId))
      .limit(1);
    if (!found) throw notFound("Utilisateur introuvable.");

    // All memberships
    const memberships = await db
      .select({
        organizationId: member.organizationId,
        orgName: organization.name,
        role: member.role,
        createdAt: member.createdAt,
      })
      .from(member)
      .innerJoin(organization, eq(organization.id, member.organizationId))
      .where(eq(member.userId, targetId));

    // Last session
    const [lastSession] = await db
      .select({
        createdAt: session.createdAt,
        ipAddress: session.ipAddress,
        userAgent: session.userAgent,
      })
      .from(session)
      .where(eq(session.userId, targetId))
      .orderBy(sql`${session.createdAt} DESC`)
      .limit(1);

    // Audit trail
    const recentAudit = await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.userId, targetId))
      .orderBy(desc(auditLog.createdAt))
      .limit(20);

    // Content counts (via memberships)
    let pubCount = 0;
    let eventCount = 0;
    if (memberships.length > 0) {
      const orgIds = memberships.map((m) => m.organizationId);
      const [pubResult, evResult] = await Promise.all([
        db.select({ count: sql<number>`count(*)::int` }).from(publication).where(sql`${publication.entityId} = ANY(SELECT id FROM entity WHERE organization_id = ANY(${orgIds}))`),
        db.select({ count: sql<number>`count(*)::int` }).from(event).where(sql`${event.entityId} = ANY(SELECT id FROM entity WHERE organization_id = ANY(${orgIds}))`),
      ]);
      pubCount = pubResult[0]?.count ?? 0;
      eventCount = evResult[0]?.count ?? 0;
    }

    return c.json({
      ...found,
      memberships,
      lastSession: lastSession ?? null,
      recentAudit,
      counts: {
        publications: pubCount,
        events: eventCount,
      },
    });
  })

  .put("/users/:id/role", requireAuth, requirePlatformRole("admin", "asa"), requireMfa, zValidator("json", roleSchema), async (c) => {
    const body = c.req.valid("json");
    const targetUserId = c.req.param("id");
    const currentUser = c.get("user");

    if (targetUserId === currentUser.id) throw badRequest("Vous ne pouvez pas modifier votre propre rôle.");

    const [existing] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.id, targetUserId))
      .limit(1);
    if (!existing) throw notFound("Utilisateur introuvable.");

    await db.update(user).set({ role: body.role }).where(eq(user.id, targetUserId));

    // Audit log
    await db.insert(auditLog).values({
      id: `alg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId: currentUser.id,
      action: "role_changed",
      targetType: "user",
      targetId: targetUserId,
      changes: { role: body.role },
    });

    return c.json({ ok: true, role: body.role });
  })

  // ─── ENTITY MANAGEMENT ──────────────────────────────────────

  .put("/entities/:id/verify", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const [existing] = await db
      .select({ id: entity.id, verified: entity.verified, name: entity.name, organizationId: entity.organizationId })
      .from(entity)
      .where(eq(entity.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Entité introuvable.");

    const newVerified = !existing.verified;
    await db.update(entity).set({ verified: newVerified, updatedAt: new Date() }).where(eq(entity.id, existing.id));

    await db.insert(auditLog).values({
      id: `alg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId: c.get("user").id,
      action: newVerified ? "entity_verified" : "entity_unverified",
      targetType: "entity",
      targetId: existing.id,
    });

    if (newVerified && existing.organizationId) {
      const [m] = await db
        .select({ email: user.email })
        .from(member)
        .innerJoin(user, eq(user.id, member.userId))
        .where(eq(member.organizationId, existing.organizationId))
        .limit(1);
      const dashUrl = `${env.BETTER_AUTH_URL}/entity/${existing.id}/admin`;
      sendEntityVerifiedEmail(m?.email ?? "", existing.name, dashUrl).catch(() => {});
    }

    return c.json({ ok: true, verified: newVerified });
  })

  .put("/entities/:id/certify", requireAuth, requirePlatformRole("asa"), requireMfa, async (c) => {
    const [existing] = await db
      .select({ id: entity.id, asaCertified: entity.asaCertified, name: entity.name, organizationId: entity.organizationId })
      .from(entity)
      .where(eq(entity.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Entité introuvable.");

    const newCertified = !existing.asaCertified;
    await db.update(entity).set({ asaCertified: newCertified, updatedAt: new Date() }).where(eq(entity.id, existing.id));

    await db.insert(auditLog).values({
      id: `alg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId: c.get("user").id,
      action: newCertified ? "entity_certified" : "entity_uncertified",
      targetType: "entity",
      targetId: existing.id,
    });

    if (newCertified && existing.organizationId) {
      const [m] = await db
        .select({ email: user.email })
        .from(member)
        .innerJoin(user, eq(user.id, member.userId))
        .where(eq(member.organizationId, existing.organizationId))
        .limit(1);
      const dashUrl = `${env.BETTER_AUTH_URL}/entity/${existing.id}/admin`;
      sendEntityCertifiedEmail(m?.email ?? "", existing.name, dashUrl).catch(() => {});
    }

    return c.json({ ok: true, asaCertified: newCertified });
  })

  .put("/entities/:id/plan", requireAuth, requirePlatformRole("admin", "asa"), zValidator("json", planSchema), async (c) => {
    const body = c.req.valid("json");
    const [existing] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(eq(entity.id, c.req.param("id")))
      .limit(1);
    if (!existing) throw notFound("Entité introuvable.");

    await db.update(entity).set({ plan: body.plan, updatedAt: new Date() }).where(eq(entity.id, existing.id));

    await db.insert(auditLog).values({
      id: `alg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId: c.get("user").id,
      action: "entity_plan_changed",
      targetType: "entity",
      targetId: existing.id,
      changes: { plan: body.plan },
    });

    return c.json({ ok: true, plan: body.plan });
  })

  // ─── ENTITY DETAIL (admin) ───────────────────────────────────

  .get("/entities", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const search = c.req.query("search");
    const status = c.req.query("status"); // "verified" | "unverified" | "suspended" | "archived"
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;

    const conds = [];
    if (status === "verified") conds.push(eq(entity.verified, true));
    if (status === "unverified") conds.push(eq(entity.verified, false));
    if (status === "suspended") conds.push(sql`${entity.suspendedAt} IS NOT NULL`);
    if (status === "archived") conds.push(sql`${entity.archivedAt} IS NOT NULL`);
    if (search) {
      conds.push(sql`(${entity.name} ILIKE ${"%" + search + "%"} OR ${entity.slug} ILIKE ${"%" + search + "%"})`);
    }

    const where = conds.length ? and(...conds) : undefined;

    const [rows, totalRow] = await Promise.all([
      db
        .select({
          id: entity.id,
          slug: entity.slug,
          name: entity.name,
          country: entity.country,
          type: entity.type,
          sectors: entity.sectors,
          verified: entity.verified,
          asaCertified: entity.asaCertified,
          plan: entity.plan,
          suspendedAt: entity.suspendedAt,
          archivedAt: entity.archivedAt,
          organizationId: entity.organizationId,
          createdAt: entity.createdAt,
        })
        .from(entity)
        .where(where)
        .orderBy(desc(entity.createdAt))
        .limit(PAGE)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(entity)
        .where(where),
    ]);

    const total = totalRow[0]?.count ?? 0;
    return c.json({
      data: rows,
      meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  .get("/entities/:id", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const [found] = await db
      .select({
        id: entity.id,
        slug: entity.slug,
        name: entity.name,
        acronym: entity.acronym,
        country: entity.country,
        continent: entity.continent,
        type: entity.type,
        sectors: entity.sectors,
        languages: entity.languages,
        shortBio: entity.shortBio,
        description: entity.description,
        logoUrl: entity.logoUrl,
        bannerUrl: entity.bannerUrl,
        foundedYear: entity.foundedYear,
        staff: entity.staff,
        budget: entity.budget,
        website: entity.website,
        contactEmail: entity.contactEmail,
        contactPhone: entity.contactPhone,
        address: entity.address,
        socialLinks: entity.socialLinks,
        verified: entity.verified,
        asaCertified: entity.asaCertified,
        plan: entity.plan,
        suspendedAt: entity.suspendedAt,
        archivedAt: entity.archivedAt,
        suspensionReason: entity.suspensionReason,
        organizationId: entity.organizationId,
        createdAt: entity.createdAt,
        updatedAt: entity.updatedAt,
      })
      .from(entity)
      .where(eq(entity.id, c.req.param("id")))
      .limit(1);
    if (!found) throw notFound("Entité introuvable.");

    // Compter les contenus
    const [pubCount, discCount, progCount, missionCount, followerCount, teamCount] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(publication).where(eq(publication.entityId, found.id)),
      db.select({ count: sql<number>`count(*)::int` }).from(discovery).where(eq(discovery.entityId, found.id)),
      db.select({ count: sql<number>`count(*)::int` }).from(program).where(eq(program.entityId, found.id)),
      db.select({ count: sql<number>`count(*)::int` }).from(mission).where(eq(mission.entityId, found.id)),
      db.select({ count: sql<number>`count(*)::int` }).from(entityFollower).where(eq(entityFollower.entityId, found.id)),
      db.select({ count: sql<number>`count(*)::int` }).from(teamMember).where(eq(teamMember.entityId, found.id)),
    ]);

    // Audit trail récent
    const recentAudit = await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.targetId, found.id))
      .orderBy(desc(auditLog.createdAt))
      .limit(20);

    return c.json({
      ...found,
      counts: {
        publications: pubCount[0]?.count ?? 0,
        discoveries: discCount[0]?.count ?? 0,
        programs: progCount[0]?.count ?? 0,
        missions: missionCount[0]?.count ?? 0,
        followers: followerCount[0]?.count ?? 0,
        teamMembers: teamCount[0]?.count ?? 0,
      },
      recentAudit,
    });
  })

  .get("/entities/:id/activity", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const entityId = c.req.param("id");

    const [existing] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(eq(entity.id, entityId))
      .limit(1);
    if (!existing) throw notFound("Entité introuvable.");

    const [recentEvents, recentPubs, recentDisc, recentProg] = await Promise.all([
      db
        .select({ id: event.id, title: event.title, status: event.status, createdAt: event.createdAt })
        .from(event)
        .where(eq(event.entityId, entityId))
        .orderBy(desc(event.createdAt))
        .limit(10),
      db
        .select({ id: publication.id, title: publication.title, status: publication.status, createdAt: publication.createdAt })
        .from(publication)
        .where(eq(publication.entityId, entityId))
        .orderBy(desc(publication.createdAt))
        .limit(10),
      db
        .select({ id: discovery.id, title: discovery.title, status: discovery.status, createdAt: discovery.createdAt })
        .from(discovery)
        .where(eq(discovery.entityId, entityId))
        .orderBy(desc(discovery.createdAt))
        .limit(10),
      db
        .select({ id: program.id, title: program.title, moderationStatus: program.moderationStatus, createdAt: program.createdAt })
        .from(program)
        .where(eq(program.entityId, entityId))
        .orderBy(desc(program.createdAt))
        .limit(10),
    ]);

    return c.json({
      events: recentEvents,
      publications: recentPubs,
      discoveries: recentDisc,
      programs: recentProg,
    });
  })

  .put("/entities/:id/status", requireAuth, requirePlatformRole("admin", "asa"), requireMfa, zValidator("json", z.object({
    status: z.enum(["active", "suspended", "archived"]),
    reason: z.string().optional(),
  })), async (c) => {
    const body = c.req.valid("json");
    const targetId = c.req.param("id");
    const currentUser = c.get("user");

    const [existing] = await db
      .select({ id: entity.id, name: entity.name, suspendedAt: entity.suspendedAt, archivedAt: entity.archivedAt, organizationId: entity.organizationId })
      .from(entity)
      .where(eq(entity.id, targetId))
      .limit(1);
    if (!existing) throw notFound("Entité introuvable.");

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    let action: string;

    if (body.status === "active") {
      updates.suspendedAt = null;
      updates.archivedAt = null;
      updates.suspensionReason = null;
      action = "entity_activated";
    } else if (body.status === "suspended") {
      updates.suspendedAt = new Date();
      updates.suspensionReason = body.reason ?? null;
      action = "entity_suspended";
    } else {
      updates.archivedAt = new Date();
      action = "entity_archived";
    }

    await db.update(entity).set(updates).where(eq(entity.id, targetId));

    await db.insert(auditLog).values({
      id: `alg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId: currentUser.id,
      action,
      targetType: "entity",
      targetId,
      changes: { status: body.status, reason: body.reason },
    });

    return c.json({ ok: true, status: body.status });
  })

  // ─── USER BAN / UNBAN ────────────────────────────────────────

  .put("/users/:id/ban", requireAuth, requirePlatformRole("admin", "asa"), zValidator("json", z.object({
    reason: z.string().min(1),
    expiresAt: z.string().datetime().optional(),
  })), async (c) => {
    const body = c.req.valid("json");
    const targetUserId = c.req.param("id");
    const currentUser = c.get("user");

    if (targetUserId === currentUser.id) throw badRequest("Vous ne pouvez pas vous bannir vous-même.");

    const [existing] = await db
      .select({ id: user.id, banned: user.banned })
      .from(user)
      .where(eq(user.id, targetUserId))
      .limit(1);
    if (!existing) throw notFound("Utilisateur introuvable.");
    if (existing.banned) throw badRequest("Utilisateur déjà banni.");

    await db.update(user).set({
      banned: true,
      banReason: body.reason,
      banExpires: body.expiresAt ? new Date(body.expiresAt) : null,
    }).where(eq(user.id, targetUserId));

    await db.insert(auditLog).values({
      id: `alg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId: currentUser.id,
      action: "user_banned",
      targetType: "user",
      targetId: targetUserId,
      changes: { reason: body.reason, expiresAt: body.expiresAt },
    });

    return c.json({ ok: true, banned: true });
  })

  .put("/users/:id/unban", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const targetUserId = c.req.param("id");
    const currentUser = c.get("user");

    const [existing] = await db
      .select({ id: user.id, banned: user.banned })
      .from(user)
      .where(eq(user.id, targetUserId))
      .limit(1);
    if (!existing) throw notFound("Utilisateur introuvable.");
    if (!existing.banned) throw badRequest("Utilisateur non banni.");

    await db.update(user).set({
      banned: false,
      banReason: null,
      banExpires: null,
    }).where(eq(user.id, targetUserId));

    await db.insert(auditLog).values({
      id: `alg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId: currentUser.id,
      action: "user_unbanned",
      targetType: "user",
      targetId: targetUserId,
    });

    return c.json({ ok: true, banned: false });
  })

  // ─── AUDIT LOGS ─────────────────────────────────────────────

  .get("/logs", requireAuth, requirePlatformRole("admin", "asa"), async (c) => {
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;

    const [rows, totalRow] = await Promise.all([
      db
        .select()
        .from(auditLog)
        .orderBy(desc(auditLog.createdAt))
        .limit(PAGE)
        .offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(auditLog),
    ]);

    const total = totalRow[0]?.count ?? 0;
    return c.json({
      data: rows,
      meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  // ─── MODERATION: PUBLICATIONS ──────────────────────────────

  .get("/moderation/publications", requireAuth, requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const status = c.req.query("status") || "pending";
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;

    const conds = [eq(publication.status, status as "pending" | "approved" | "rejected")];

    const [rows, totalRow] = await Promise.all([
      db
        .select({
          id: publication.id,
          title: publication.title,
          type: publication.type,
          summary: publication.summary,
          status: publication.status,
          createdAt: publication.createdAt,
          entityId: publication.entityId,
          entityName: entity.name,
          createdByName: user.name,
        })
        .from(publication)
        .innerJoin(entity, eq(entity.id, publication.entityId))
        .leftJoin(user, eq(user.id, publication.createdBy))
        .where(and(...conds))
        .orderBy(desc(publication.createdAt))
        .limit(PAGE)
        .offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(publication).where(and(...conds)),
    ]);

    const total = totalRow[0]?.count ?? 0;
    return c.json({
      data: rows,
      meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  .put("/moderation/publications/:id", requireAuth, requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const body = await c.req.json<{ status: "approved" | "rejected" }>();
    if (!body.status || !["approved", "rejected"].includes(body.status)) {
      throw badRequest("status must be 'approved' ou 'rejected'.");
    }
    await db.update(publication).set({ status: body.status, updatedAt: new Date() }).where(eq(publication.id, c.req.param("id")));
    return c.json({ ok: true });
  })

  // ─── MODERATION: DISCOVERIES ───────────────────────────────

  .get("/moderation/discoveries", requireAuth, requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const status = c.req.query("status") || "pending";
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;

    const conds = [eq(discovery.status, status as "pending" | "approved" | "rejected")];

    const [rows, totalRow] = await Promise.all([
      db
        .select({
          id: discovery.id,
          title: discovery.title,
          type: discovery.type,
          domain: discovery.domain,
          summary: discovery.summary,
          status: discovery.status,
          createdAt: discovery.createdAt,
          entityId: discovery.entityId,
          entityName: entity.name,
          createdByName: user.name,
        })
        .from(discovery)
        .innerJoin(entity, eq(entity.id, discovery.entityId))
        .leftJoin(user, eq(user.id, discovery.createdBy))
        .where(and(...conds))
        .orderBy(desc(discovery.createdAt))
        .limit(PAGE)
        .offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(discovery).where(and(...conds)),
    ]);

    const total = totalRow[0]?.count ?? 0;
    return c.json({
      data: rows,
      meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  .put("/moderation/discoveries/:id", requireAuth, requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const body = await c.req.json<{ status: "approved" | "rejected" }>();
    if (!body.status || !["approved", "rejected"].includes(body.status)) {
      throw badRequest("status must be 'approved' ou 'rejected'.");
    }
    await db.update(discovery).set({ status: body.status, updatedAt: new Date() }).where(eq(discovery.id, c.req.param("id")));
    return c.json({ ok: true });
  })

  // ─── MODERATION: PROGRAMS ──────────────────────────────────

  .get("/moderation/programs", requireAuth, requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const status = c.req.query("status") || "pending";
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;

    const conds = [eq(program.moderationStatus, status as "pending" | "approved" | "rejected")];

    const [rows, totalRow] = await Promise.all([
      db
        .select({
          id: program.id,
          title: program.title,
          domain: program.domain,
          summary: program.summary,
          status: program.status,
          moderationStatus: program.moderationStatus,
          createdAt: program.createdAt,
          entityId: program.entityId,
          entityName: entity.name,
          createdByName: user.name,
        })
        .from(program)
        .innerJoin(entity, eq(entity.id, program.entityId))
        .leftJoin(user, eq(user.id, program.createdBy))
        .where(and(...conds))
        .orderBy(desc(program.createdAt))
        .limit(PAGE)
        .offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(program).where(and(...conds)),
    ]);

    const total = totalRow[0]?.count ?? 0;
    return c.json({
      data: rows,
      meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  .put("/moderation/programs/:id", requireAuth, requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const body = await c.req.json<{ status: "approved" | "rejected" }>();
    if (!body.status || !["approved", "rejected"].includes(body.status)) {
      throw badRequest("status must be 'approved' ou 'rejected'.");
    }
    await db.update(program).set({ moderationStatus: body.status, updatedAt: new Date() }).where(eq(program.id, c.req.param("id")));
    return c.json({ ok: true });
  })

  // ─── MODERATION: REPORTS ───────────────────────────────────

  .get("/moderation/reports", requireAuth, requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const status = c.req.query("status") || "pending";
    const targetType = c.req.query("targetType");
    const reason = c.req.query("reason");
    const page = Number(c.req.query("page") || 1);
    const offset = (page - 1) * PAGE;

    const conds = [eq(contentReport.status, status)];
    if (targetType) conds.push(eq(contentReport.targetType, targetType));
    if (reason) conds.push(eq(contentReport.reason, reason));

    const [rows, totalRow] = await Promise.all([
      db
        .select({
          id: contentReport.id,
          reporterId: contentReport.reporterId,
          reporterName: user.name,
          reporterEmail: user.email,
          targetType: contentReport.targetType,
          targetId: contentReport.targetId,
          reason: contentReport.reason,
          description: contentReport.description,
          status: contentReport.status,
          reviewedBy: contentReport.reviewedBy,
          reviewedAt: contentReport.reviewedAt,
          resolutionNote: contentReport.resolutionNote,
          createdAt: contentReport.createdAt,
        })
        .from(contentReport)
        .leftJoin(user, eq(user.id, contentReport.reporterId))
        .where(and(...conds))
        .orderBy(desc(contentReport.createdAt))
        .limit(PAGE)
        .offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(contentReport).where(and(...conds)),
    ]);

    const total = totalRow[0]?.count ?? 0;
    return c.json({
      data: rows,
      meta: { total, page, pageSize: PAGE, totalPages: Math.ceil(total / PAGE) },
    });
  })

  .get("/moderation/reports/:id", requireAuth, requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const [row] = await db
      .select({
        id: contentReport.id,
        reporterId: contentReport.reporterId,
        reporterName: user.name,
        reporterEmail: user.email,
        targetType: contentReport.targetType,
        targetId: contentReport.targetId,
        reason: contentReport.reason,
        description: contentReport.description,
        status: contentReport.status,
        reviewedBy: contentReport.reviewedBy,
        reviewedAt: contentReport.reviewedAt,
        resolutionNote: contentReport.resolutionNote,
        createdAt: contentReport.createdAt,
      })
      .from(contentReport)
      .leftJoin(user, eq(user.id, contentReport.reporterId))
      .where(eq(contentReport.id, c.req.param("id")))
      .limit(1);
    if (!row) throw notFound("Signalement introuvable.");
    return c.json(row);
  })

  .put("/moderation/reports/:id", requireAuth, requirePlatformRole("moderator", "admin", "asa"), async (c) => {
    const body = await c.req.json<{ status: "resolved" | "dismissed"; resolutionNote?: string }>();
    if (!body.status || !["resolved", "dismissed"].includes(body.status)) {
      throw badRequest("status must be 'resolved' ou 'dismissed'.");
    }
    const currentUser = c.get("user");
    await db
      .update(contentReport)
      .set({
        status: body.status,
        reviewedBy: currentUser!.id,
        reviewedAt: new Date(),
        resolutionNote: body.resolutionNote ?? null,
      })
      .where(eq(contentReport.id, c.req.param("id")));
    return c.json({ ok: true });
  });
