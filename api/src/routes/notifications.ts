/**
 * Notifications in-app de l'utilisateur courant (F-NOTIF).
 *
 *   GET   /notifications           liste (récentes d'abord) + compteur non-lus
 *   POST  /notifications/read-all  marque tout comme lu
 *   POST  /notifications/:id/read  marque une notification comme lue
 */
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../db";
import { notification } from "../db/schema/business";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";

export const notificationsRoutes = new Hono<{ Variables: AuthedVars }>()
  .use(requireAuth)
  .get("/", async (c) => {
    const user = c.get("user");
    const rows = await db
      .select()
      .from(notification)
      .where(eq(notification.userId, user.id))
      .orderBy(desc(notification.createdAt))
      .limit(30);
    const unreadRows = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(notification)
      .where(and(eq(notification.userId, user.id), isNull(notification.readAt)));
    return c.json({ data: rows, unread: unreadRows[0]?.n ?? 0 });
  })
  .post("/read-all", async (c) => {
    const user = c.get("user");
    await db
      .update(notification)
      .set({ readAt: new Date() })
      .where(and(eq(notification.userId, user.id), isNull(notification.readAt)));
    return c.json({ ok: true });
  })
  .post("/:id/read", async (c) => {
    const user = c.get("user");
    await db
      .update(notification)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notification.id, c.req.param("id")),
          eq(notification.userId, user.id),
        ),
      );
    return c.json({ ok: true });
  });
