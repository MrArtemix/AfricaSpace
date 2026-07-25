/**
 * Garde : exige un utilisateur authentifié. Renvoie 401 sinon.
 * Après ce middleware, `c.var.user` est non-null.
 */
import { createMiddleware } from "hono/factory";
import { unauthorized } from "../lib/errors";
import type { Session } from "../auth";

export type AuthedVars = {
  user: Session["user"];
  session: Session["session"];
};

export const requireAuth = createMiddleware<{ Variables: AuthedVars }>(
  async (c, next) => {
    if (!c.get("user")) throw unauthorized();
    await next();
  },
);
