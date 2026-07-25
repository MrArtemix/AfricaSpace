/**
 * Dispatcher email — lit l'outbox et envoie les emails via le mailer.
 *
 * Exécuté en boucle (pg-boss ou cron) ou manuellement via :
 *   bun run dispatch-emails
 *
 * Stratégie :
 *   1. Sélectionne les outbox entries non dispatchées (LIMIT 50)
 *   2. Pour chaque entry, résout le topic → appel mailer approprié
 *   3. Marque comme dispatché ou incrémente les tentatives
 *   4. Max 5 tentatives avant abandon
 */
import { and, asc, eq, lte, isNull } from "drizzle-orm";
import { db, pool } from "../db";
import { outbox } from "../db/schema/business";
import {
  sendMagicLinkEmail,
  sendResetPasswordEmail,
  sendClaimReceivedEmail,
  sendClaimApprovedEmail,
  sendClaimRejectedEmail,
  sendRegisterReceivedEmail,
  sendRegisterApprovedEmail,
  sendRegisterRejectedEmail,
  sendContactRequestEmail,
  sendEventInviteEmail,
  sendWeeklyDigestEmail,
  sendWelcomeEmail,
} from "./mailer";
import type { EmailTopic } from "./enqueue-email";

const MAX_ATTEMPTS = 5;
const BATCH_SIZE = 50;

type TopicHandler = (payload: Record<string, unknown>) => Promise<void>;

const handlers: Record<EmailTopic, TopicHandler> = {
  "email.magic_link": async (p) =>
    sendMagicLinkEmail(p.to as string, p.url as string),

  "email.reset_password": async (p) =>
    sendResetPasswordEmail(p.to as string, p.url as string),

  "email.welcome": async (p) =>
    sendWelcomeEmail(p.to as string, p.name as string, p.dashboardUrl as string),

  "email.claim_received": async (p) =>
    sendClaimReceivedEmail(p.to as string, p.entityName as string, p.claimId as string),

  "email.claim_approved": async (p) =>
    sendClaimApprovedEmail(p.to as string, p.entityName as string, p.dashboardUrl as string),

  "email.claim_rejected": async (p) =>
    sendClaimRejectedEmail(p.to as string, p.entityName as string, p.reason as string | undefined),

  "email.register_received": async (p) =>
    sendRegisterReceivedEmail(p.to as string, p.orgName as string, p.requestId as string),

  "email.register_approved": async (p) =>
    sendRegisterApprovedEmail(
      p.to as string,
      p.orgName as string,
      p.signInUrl as string,
      p.dashboardUrl as string,
    ),

  "email.register_rejected": async (p) =>
    sendRegisterRejectedEmail(p.to as string, p.orgName as string, p.reason as string | undefined),

  "email.contact_request": async (p) =>
    sendContactRequestEmail(
      p.to as string,
      p.entityName as string,
      p.senderName as string,
      p.subject as string,
      p.dashboardUrl as string,
    ),

  "email.event_invite": async (p) =>
    sendEventInviteEmail(
      p.to as string,
      p.eventTitle as string,
      p.eventDate as string,
      p.eventUrl as string,
      p.registrationUrl as string | undefined,
    ),

  "email.weekly_digest": async (p) =>
    sendWeeklyDigestEmail(
      p.to as string,
      p.entityCount as number,
      p.eventCount as number,
      p.newEntities as { name: string; slug: string }[],
      p.upcomingEvents as { title: string; startDate: string }[],
      p.appUrl as string,
    ),
};

async function dispatchBatch(): Promise<{ processed: number; failed: number }> {
  const rows = await db
    .select()
    .from(outbox)
    .where(
      and(
        isNull(outbox.dispatchedAt),
        lte(outbox.attempts, MAX_ATTEMPTS),
      ),
    )
    .orderBy(asc(outbox.createdAt))
    .limit(BATCH_SIZE);

  let processed = 0;
  let failed = 0;

  for (const row of rows) {
    const handler = handlers[row.topic as EmailTopic];
    if (!handler) {
      console.error(`[dispatcher] Topic inconnu : ${row.topic}`);
      await db
        .update(outbox)
        .set({ attempts: MAX_ATTEMPTS + 1 })
        .where(eq(outbox.id, row.id));
      failed++;
      continue;
    }

    try {
      await handler(row.payload as Record<string, unknown>);
      await db
        .update(outbox)
        .set({ dispatchedAt: new Date() })
        .where(eq(outbox.id, row.id));
      processed++;
    } catch (err) {
      console.error(`[dispatcher] Erreur pour ${row.topic} (${row.id}) :`, err);
      await db
        .update(outbox)
        .set({ attempts: row.attempts + 1 })
        .where(eq(outbox.id, row.id));
      failed++;
    }
  }

  return { processed, failed };
}

async function main() {
  console.log("[dispatcher] Début du dispatch...");
  const { processed, failed } = await dispatchBatch();
  console.log(`[dispatcher] Terminé : ${processed} envoyés, ${failed} échoués.`);
  await pool.end();
}

main().catch(async (err) => {
  console.error("[dispatcher] Erreur fatale :", err);
  await pool.end().catch(() => {});
  process.exit(1);
});
