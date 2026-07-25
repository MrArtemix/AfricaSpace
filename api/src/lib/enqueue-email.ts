/**
 * Helper pour enfiler des emails dans l'outbox transactionnel.
 *
 * Utilisation dans les handlers :
 * ```ts
 * await enqueueEmail(tx, "email.claim_received", {
 *   to: user.email,
 *   entityName: entity.name,
 *   claimId: claim.id,
 * });
 * ```
 *
 * L'insertion est dans la même transaction que l'opération métier,
 * garantissant qu'aucun email n'est envoyé sans que la donnée existe.
 */
import { type Tx } from "../db";
import { outbox } from "../db/schema/business";
import { newId } from "../lib/ids";

export type EmailTopic =
  | "email.magic_link"
  | "email.reset_password"
  | "email.welcome"
  | "email.claim_received"
  | "email.claim_approved"
  | "email.claim_rejected"
  | "email.register_received"
  | "email.register_approved"
  | "email.register_rejected"
  | "email.contact_request"
  | "email.event_invite"
  | "email.weekly_digest";

export async function enqueueEmail(
  tx: Tx,
  topic: EmailTopic,
  payload: Record<string, unknown>,
): Promise<void> {
  await tx.insert(outbox).values({
    id: newId("outbox"),
    topic,
    payload,
  });
}
