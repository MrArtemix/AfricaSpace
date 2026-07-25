/**
 * Middleware universel : injecte `user` et `session` dans le contexte.
 * Aucune protection ici — juste de la lecture. Les gardes `requireAuth`,
 * `requireOrg`, `requirePermission`, `requirePlatformRole` s'ajoutent sur
 * les routes qui les nécessitent.
 */
import { createMiddleware } from "hono/factory";
import { auth, type Session } from "../auth";

export type SessionVars = {
  user: Session["user"] | null;
  session: Session["session"] | null;
};

export const sessionMiddleware = createMiddleware<{ Variables: SessionVars }>(
  async (c, next) => {
    const result = await auth.api.getSession({ headers: c.req.raw.headers });
    c.set("user", result?.user ?? null);
    c.set("session", result?.session ?? null);
    await next();
  },
);
