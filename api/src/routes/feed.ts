/**
 * Feed social + interactions (likes, bookmarks).
 *
 *   GET    /feed                  feed personnalisé (cursor pagination)
 *   GET    /feed/likes            statut like en batch
 *   POST   /feed/like             aimer un contenu
 *   DELETE /feed/like             retirer un like
 *   GET    /feed/bookmarks        liste des bookmarks
 *   POST   /feed/bookmark         sauvegarder un contenu
 *   DELETE /feed/bookmark         retirer une sauvegarde
 */
import { zValidator } from "@hono/zod-validator";
import { and, desc, eq, sql, inArray, or, lt } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db";
import {
  publication,
  discovery,
  entity,
  entityFollower,
  contentLike,
  contentBookmark,
} from "../db/schema/business";
import { notFound } from "../lib/errors";
import { newId } from "../lib/ids";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import type { SessionVars } from "../middleware/session";

const FEED_PAGE = 20;

const feedQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(FEED_PAGE),
});

const interactionBody = z.object({
  contentType: z.enum(["publication", "discovery"]),
  contentId: z.string().min(1),
});

const likesQuery = z.object({
  ids: z.string().min(1),
});

const bookmarksQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(FEED_PAGE),
});

export const feedRoutes = new Hono<{ Variables: SessionVars & AuthedVars }>()

  // ── GET /feed ────────────────────────────────────────────────
  .get("/feed", zValidator("query", feedQuery), async (c) => {
    const user = c.get("user");
    const q = c.req.valid("query");

    let entityIds: string[] | null = null;

    if (user) {
      const followedEntities = await db
        .select({ entityId: entityFollower.entityId })
        .from(entityFollower)
        .where(eq(entityFollower.userId, user.id));
      entityIds = followedEntities.map((f) => f.entityId);
    }

    const cursorDate = q.cursor ? new Date(q.cursor) : null;

    const pubConds = [eq(publication.status, "approved")];
    if (entityIds && entityIds.length > 0) {
      pubConds.push(inArray(publication.entityId, entityIds));
    }
    if (cursorDate) pubConds.push(lt(publication.publishedAt, cursorDate));

    const disConds = [eq(discovery.status, "approved")];
    if (entityIds && entityIds.length > 0) {
      disConds.push(inArray(discovery.entityId, entityIds));
    }
    if (cursorDate) disConds.push(lt(discovery.publishedAt, cursorDate));

    const [pubs, discs] = await Promise.all([
      db
        .select({
          id: publication.id,
          entityId: publication.entityId,
          title: publication.title,
          slug: publication.slug,
          type: publication.type,
          summary: publication.summary,
          author: publication.author,
          imageUrl: publication.imageUrl,
          lang: publication.lang,
          publishedAt: publication.publishedAt,
          likeCount: publication.likeCount,
          entityType: sql<string>`'publication'`.as("item_type"),
          entityName: entity.name,
          entitySlug: entity.slug,
          entityCountry: entity.country,
          entityLogoUrl: entity.logoUrl,
        })
        .from(publication)
        .innerJoin(entity, eq(publication.entityId, entity.id))
        .where(and(...pubConds))
        .orderBy(desc(publication.publishedAt))
        .limit(q.limit + 1),
      db
        .select({
          id: discovery.id,
          entityId: discovery.entityId,
          title: discovery.title,
          slug: discovery.slug,
          type: discovery.type,
          domain: discovery.domain,
          summary: discovery.summary,
          imageUrl: discovery.imageUrl,
          publishedAt: discovery.publishedAt,
          likeCount: discovery.likeCount,
          entityType: sql<string>`'discovery'`.as("item_type"),
          entityName: entity.name,
          entitySlug: entity.slug,
          entityCountry: entity.country,
          entityLogoUrl: entity.logoUrl,
        })
        .from(discovery)
        .innerJoin(entity, eq(discovery.entityId, entity.id))
        .where(and(...disConds))
        .orderBy(desc(discovery.publishedAt))
        .limit(q.limit + 1),
    ]);

    const allItems = [...pubs, ...discs].sort((a, b) => {
      const da = a.publishedAt?.getTime() ?? 0;
      const db2 = b.publishedAt?.getTime() ?? 0;
      return db2 - da;
    });

    const hasMore = allItems.length > q.limit;
    const items = hasMore ? allItems.slice(0, q.limit) : allItems;
    const lastItem = items[items.length - 1];
    const nextCursor = hasMore && lastItem?.publishedAt
      ? lastItem.publishedAt.toISOString()
      : null;

    return c.json({ data: items, meta: { nextCursor } });
  })

  // ── GET /feed/likes ──────────────────────────────────────────
  .get("/feed/likes", requireAuth, zValidator("query", likesQuery), async (c) => {
    const user = c.get("user");
    const q = c.req.valid("query");

    const ids = q.ids.split(",").map((s) => s.trim()).filter(Boolean);
    if (ids.length === 0) return c.json({ liked: [] });

    const pairs = ids.map((id) => {
      const slash = id.indexOf("/");
      if (slash === -1) return null;
      return { contentType: id.slice(0, slash), contentId: id.slice(slash + 1) };
    }).filter(Boolean) as { contentType: string; contentId: string }[];

    if (pairs.length === 0) return c.json({ liked: [] });

    const likes = await db
      .select({ contentType: contentLike.contentType, contentId: contentLike.contentId })
      .from(contentLike)
      .where(
        and(
          eq(contentLike.userId, user.id),
          or(
            ...pairs.map((p) =>
              and(
                eq(contentLike.contentType, p.contentType),
                eq(contentLike.contentId, p.contentId),
              )
            ),
          ),
        ),
      );

    const liked = likes.map((l) => `${l.contentType}/${l.contentId}`);
    return c.json({ liked });
  })

  // ── POST /feed/like ──────────────────────────────────────────
  .post("/feed/like", requireAuth, zValidator("json", interactionBody), async (c) => {
    const user = c.get("user");
    const body = c.req.valid("json");

    const table = body.contentType === "publication" ? publication : discovery;
    const [target] = await db
      .select({ id: table.id })
      .from(table)
      .where(eq(table.id, body.contentId))
      .limit(1);
    if (!target) throw notFound("Contenu introuvable.");

    const existing = await db
      .select({ id: contentLike.id })
      .from(contentLike)
      .where(
        and(
          eq(contentLike.userId, user.id),
          eq(contentLike.contentType, body.contentType),
          eq(contentLike.contentId, body.contentId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      return c.json({ ok: true, liked: true });
    }

    await db.insert(contentLike).values({
      id: newId("contentLike"),
      userId: user.id,
      contentType: body.contentType,
      contentId: body.contentId,
    });

    await db
      .update(table)
      .set({ likeCount: sql`${table.likeCount} + 1` })
      .where(eq(table.id, body.contentId));

    return c.json({ ok: true, liked: true }, 201);
  })

  // ── DELETE /feed/like ────────────────────────────────────────
  .delete("/feed/like", requireAuth, zValidator("json", interactionBody), async (c) => {
    const user = c.get("user");
    const body = c.req.valid("json");

    const table = body.contentType === "publication" ? publication : discovery;

    const deleted = await db
      .delete(contentLike)
      .where(
        and(
          eq(contentLike.userId, user.id),
          eq(contentLike.contentType, body.contentType),
          eq(contentLike.contentId, body.contentId),
        ),
      )
      .returning({ id: contentLike.id });

    if (deleted.length > 0) {
      await db
        .update(table)
        .set({ likeCount: sql`GREATEST(${table.likeCount} - 1, 0)` })
        .where(eq(table.id, body.contentId));
    }

    return c.json({ ok: true, liked: false });
  })

  // ── GET /feed/bookmarks ──────────────────────────────────────
  .get("/feed/bookmarks", requireAuth, zValidator("query", bookmarksQuery), async (c) => {
    const user = c.get("user");
    const q = c.req.valid("query");

    const conds = [eq(contentBookmark.userId, user.id)];
    if (q.cursor) {
      const cursorDate = new Date(q.cursor);
      conds.push(lt(contentBookmark.createdAt, cursorDate));
    }

    const rows = await db
      .select({
        id: contentBookmark.id,
        contentType: contentBookmark.contentType,
        contentId: contentBookmark.contentId,
        createdAt: contentBookmark.createdAt,
      })
      .from(contentBookmark)
      .where(and(...conds))
      .orderBy(desc(contentBookmark.createdAt))
      .limit(q.limit + 1);

    const hasMore = rows.length > q.limit;
    const items = hasMore ? rows.slice(0, q.limit) : rows;
    const lastItem = items[items.length - 1];
    const nextCursor = hasMore && lastItem?.createdAt
      ? lastItem.createdAt.toISOString()
      : null;

    const pubIds = items.filter((i) => i.contentType === "publication").map((i) => i.contentId);
    const disIds = items.filter((i) => i.contentType === "discovery").map((i) => i.contentId);

    const [pubs, discs] = await Promise.all([
      pubIds.length > 0
        ? db
            .select({
              id: publication.id,
              title: publication.title,
              slug: publication.slug,
              type: publication.type,
              summary: publication.summary,
              imageUrl: publication.imageUrl,
              publishedAt: publication.publishedAt,
              entityName: entity.name,
              entitySlug: entity.slug,
              entityCountry: entity.country,
            })
            .from(publication)
            .innerJoin(entity, eq(publication.entityId, entity.id))
            .where(inArray(publication.id, pubIds))
        : [],
      disIds.length > 0
        ? db
            .select({
              id: discovery.id,
              title: discovery.title,
              slug: discovery.slug,
              type: discovery.type,
              domain: discovery.domain,
              summary: discovery.summary,
              imageUrl: discovery.imageUrl,
              publishedAt: discovery.publishedAt,
              entityName: entity.name,
              entitySlug: entity.slug,
              entityCountry: entity.country,
            })
            .from(discovery)
            .innerJoin(entity, eq(discovery.entityId, entity.id))
            .where(inArray(discovery.id, disIds))
        : [],
    ]);

    const pubMap = new Map(pubs.map((p) => [p.id, { ...p, contentType: "publication" as const }]));
    const disMap = new Map(discs.map((d) => [d.id, { ...d, contentType: "discovery" as const }]));

    const enriched = items.map((item) => {
      const data = item.contentType === "publication"
        ? pubMap.get(item.contentId)
        : disMap.get(item.contentId);
      return { ...item, data: data ?? null };
    });

    return c.json({ data: enriched, meta: { nextCursor } });
  })

  // ── POST /feed/bookmark ──────────────────────────────────────
  .post("/feed/bookmark", requireAuth, zValidator("json", interactionBody), async (c) => {
    const user = c.get("user");
    const body = c.req.valid("json");

    const existing = await db
      .select({ id: contentBookmark.id })
      .from(contentBookmark)
      .where(
        and(
          eq(contentBookmark.userId, user.id),
          eq(contentBookmark.contentType, body.contentType),
          eq(contentBookmark.contentId, body.contentId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      return c.json({ ok: true, bookmarked: true });
    }

    await db.insert(contentBookmark).values({
      id: newId("contentBookmark"),
      userId: user.id,
      contentType: body.contentType,
      contentId: body.contentId,
    });

    return c.json({ ok: true, bookmarked: true }, 201);
  })

  // ── DELETE /feed/bookmark ────────────────────────────────────
  .delete("/feed/bookmark", requireAuth, zValidator("json", interactionBody), async (c) => {
    const user = c.get("user");
    const body = c.req.valid("json");

    await db
      .delete(contentBookmark)
      .where(
        and(
          eq(contentBookmark.userId, user.id),
          eq(contentBookmark.contentType, body.contentType),
          eq(contentBookmark.contentId, body.contentId),
        ),
      );

    return c.json({ ok: true, bookmarked: false });
  });
