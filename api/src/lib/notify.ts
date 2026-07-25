/**
 * Création de notifications in-app + déclenchement push (F-NOTIF-01).
 *
 * En V1 : insertion in-app synchrone. Le push web (OneSignal) est déclenché
 * best-effort si les clés sont configurées ; sinon on log en dev. En prod, ce
 * déclenchement passera par l'outbox → pg-boss (garantie transactionnelle).
 */
import { db } from "../db";
import { notification } from "../db/schema/business";
import { newId } from "./ids";
import { env } from "../env";

type NotifyInput = {
  userId: string;
  type: string;
  title: string;
  body?: string;
  url?: string;
};

export async function notify(input: NotifyInput): Promise<void> {
  await db.insert(notification).values({
    id: newId("notification"),
    userId: input.userId,
    type: input.type,
    channel: "in_app",
    status: "sent",
    title: input.title,
    body: input.body ?? null,
    url: input.url ?? null,
    sentAt: new Date(),
  });

  await sendPush(input);
}

/** Push web via OneSignal (no-op si non configuré). */
async function sendPush(input: NotifyInput): Promise<void> {
  if (!env.ONESIGNAL_APP_ID || !env.ONESIGNAL_API_KEY) {
    console.log(`[push:dev] ${input.title}`);
    return;
  }
  try {
    await fetch("https://onesignal.com/api/v1/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${env.ONESIGNAL_API_KEY}`,
      },
      body: JSON.stringify({
        app_id: env.ONESIGNAL_APP_ID,
        include_external_user_ids: [input.userId],
        headings: { en: input.title, fr: input.title },
        contents: { en: input.body ?? input.title, fr: input.body ?? input.title },
        url: input.url,
      }),
    });
  } catch (err) {
    console.error("[push] échec OneSignal :", err);
  }
}
