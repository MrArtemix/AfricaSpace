/**
 * Garde multi-tenant : résout l'organisation active de la session et le rôle
 * du membre, puis les injecte dans le contexte (`organizationId`, `memberRole`).
 *
 * Une entité revendiquée (F-ANN-04) est reliée à une organisation Better-Auth ;
 * l'entity_manager en est le membre owner. Defense-in-depth : chaque handler
 * DOIT en plus filtrer ses requêtes par `organizationId`.
 *
 * Ajout : rejet des entités suspended/archived.
 */
import { and, eq } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import { db, schema } from "../db";
import { forbidden } from "../lib/errors";
import type { AuthedVars } from "./require-auth";

export type OrgVars = AuthedVars & {
  organizationId: string;
  memberRole: string;
};

export const requireOrg = createMiddleware<{ Variables: OrgVars }>(
  async (c, next) => {
    const user = c.get("user");
    const session = c.get("session");
    if (!user || !session) throw forbidden("Session absente.");

    const organizationId = (session as { activeOrganizationId?: string | null })
      .activeOrganizationId;
    if (!organizationId)
      throw forbidden("Aucune organisation active sélectionnée.");

    const [member] = await db
      .select({ role: schema.member.role })
      .from(schema.member)
      .where(
        and(
          eq(schema.member.userId, user.id),
          eq(schema.member.organizationId, organizationId),
        ),
      )
      .limit(1);

    if (!member) throw forbidden("Vous n'êtes pas membre de cette organisation.");

    // Vérifier que l'entité liée n'est pas suspended/archived
    const [org] = await db
      .select({ entityId: schema.organization.entityId })
      .from(schema.organization)
      .where(eq(schema.organization.id, organizationId))
      .limit(1);

    if (org?.entityId) {
      const [entity] = await db
        .select({ suspendedAt: schema.entity.suspendedAt, archivedAt: schema.entity.archivedAt })
        .from(schema.entity)
        .where(eq(schema.entity.id, org.entityId))
        .limit(1);

      if (entity?.suspendedAt || entity?.archivedAt) {
        const status = entity.archivedAt ? "archivée" : "suspendue";
        throw forbidden(`Cette organisation est ${status}. Contactez le support pour plus d'informations.`);
      }
    }

    c.set("organizationId", organizationId);
    c.set("memberRole", member.role);
    await next();
  },
);
