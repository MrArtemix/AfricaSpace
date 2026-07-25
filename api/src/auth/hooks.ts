/**
 * Hooks Better-Auth.
 *
 * `sessionCreateBefore` : à la création d'une session, si aucune organisation
 * active n'est fixée, on positionne la première organisation dont l'utilisateur
 * est membre. Cela amène directement les entity_managers sur la niche de leur
 * entité après connexion.
 */
import { eq } from "drizzle-orm";
import { db, schema } from "../db";

type SessionInput = {
  userId: string;
  activeOrganizationId?: string | null;
  [k: string]: unknown;
};

export async function sessionCreateBefore(session: SessionInput) {
  if (!session.activeOrganizationId) {
    const [row] = await db
      .select({ organizationId: schema.member.organizationId })
      .from(schema.member)
      .where(eq(schema.member.userId, session.userId))
      .limit(1);
    if (row) {
      return { data: { ...session, activeOrganizationId: row.organizationId } };
    }
  }
  return { data: session };
}
