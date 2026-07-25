/**
 * Garde d'autorisation sur les ressources scopées à l'organisation
 * (entité, mission, événement...). S'appuie sur les rôles d'organisation
 * définis dans `auth/roles.ts` (Better-Auth Access Control).
 *
 * À utiliser APRÈS `requireOrg` (a besoin de `memberRole`).
 */
import { createMiddleware } from "hono/factory";
import { forbidden } from "../lib/errors";
import { orgRoles, type OrgResource, type OrgRoleName } from "../auth/roles";
import type { OrgVars } from "./require-org";

export function requirePermission<R extends OrgResource>(
  resource: R,
  action: string,
) {
  return createMiddleware<{ Variables: OrgVars }>(async (c, next) => {
    const role = c.get("memberRole") as OrgRoleName;
    const roleDef = orgRoles[role];
    if (!roleDef) throw forbidden("Rôle inconnu.");

    const result = roleDef.authorize({ [resource]: [action] } as never);
    if (!result.success)
      throw forbidden(`Permission manquante : ${resource}:${action}.`);

    await next();
  });
}
