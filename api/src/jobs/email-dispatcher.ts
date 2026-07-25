/**
 * Dispatcher de notifications email via l'outbox pattern.
 *
 * 1. Les opérations métier INSERT dans la table `outbox` (même transaction)
 * 2. Ce worker poll les jobs et les traite
 * 3. Envoi via Resend (via mailer.ts)
 * 4. UPDATE dispatchedAt + attempts
 *
 * Usage : `bun run src/jobs/email-dispatcher.ts` (dev) ou monté dans le serveur (prod).
 */
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "../db";
import { outbox } from "../db/schema/business";
import {
  sendMagicLinkEmail,
  sendResetPasswordEmail,
  sendClaimReceivedEmail,
  sendClaimApprovedEmail,
  sendClaimRejectedEmail,
  sendWelcomeEmail,
  sendContactRequestEmail,
  sendEventInviteEmail,
  sendWeeklyDigestEmail,
  sendRegisterReceivedEmail,
  sendRegisterApprovedEmail,
  sendRegisterRejectedEmail,
  sendEntityVerifiedEmail,
  sendEntityCertifiedEmail,
} from "../lib/mailer";

const POLL_INTERVAL_MS = 5_000;
const MAX_ATTEMPTS = 3;

type OutboxPayload = {
  [key: string]: unknown;
};

const handlers: Record<string, (payload: OutboxPayload) => Promise<void>> = {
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

  "email.entity_verified": async (p) =>
    sendEntityVerifiedEmail(p.to as string, p.entityName as string, p.dashboardUrl as string),

  "email.entity_certified": async (p) =>
    sendEntityCertifiedEmail(p.to as string, p.entityName as string, p.dashboardUrl as string),
};

async function processBatch(): Promise<number> {
  const jobs = await db
    .select()
    .from(outbox)
    .where(
      and(
        eq(outbox.dispatchedAt, sql`null`),
        sql`${outbox.attempts} < ${MAX_ATTEMPTS}`,
      ),
    )
    .orderBy(asc(outbox.createdAt))
    .limit(20);

  if (jobs.length === 0) return 0;

  let processed = 0;
  for (const job of jobs) {
    const handler = handlers[job.topic];
    if (!handler) {
      console.warn(`[outbox] topic inconnu : ${job.topic}`);
      await db
        .update(outbox)
        .set({ dispatchedAt: new Date(), attempts: sql`${outbox.attempts} + 1` })
        .where(eq(outbox.id, job.id));
      continue;
    }

    try {
      await handler(job.payload as OutboxPayload);
      await db
        .update(outbox)
        .set({ dispatchedAt: new Date() })
        .where(eq(outbox.id, job.id));
      processed++;
    } catch (err) {
      console.error(`[outbox] échec job ${job.id} (${job.topic}):`, err);
      await db
        .update(outbox)
        .set({ attempts: sql`${outbox.attempts} + 1` })
        .where(eq(outbox.id, job.id));
    }
  }

  return processed;
}

async function loop() {
  console.log("[outbox] Dispatcher email démarré.");
  while (true) {
    try {
      const count = await processBatch();
      if (count > 0) console.log(`[outbox] ${count} email(s) envoyé(s).`);
    } catch (err) {
      console.error("[outbox] erreur cycle :", err);
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}

// Si lancé directement, démarre le loop.
// Si importé, le caller décide quand démarrer.
if (import.meta.main) {
  loop();
}

export { processBatch, handlers };
