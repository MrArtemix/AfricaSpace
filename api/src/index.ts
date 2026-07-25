/**
 * Point d'entrée du serveur (Bun). `bun run dev` / `bun run start`.
 */
import { app } from "./app";
import { env } from "./env";
import { processBatch } from "./jobs/email-dispatcher";

// ─── Email dispatcher (outbox pattern) ─────────────────────
const POLL_MS = 5_000;
async function emailLoop() {
  console.log("[outbox] Dispatcher email démarré.");
  while (true) {
    try {
      const count = await processBatch();
      if (count > 0) console.log(`[outbox] ${count} email(s) envoyé(s).`);
    } catch (err) {
      console.error("[outbox] erreur cycle :", err);
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
}
emailLoop();

console.log(`🚀 Africa Space API — http://localhost:${env.PORT}`);

export default {
  port: env.PORT,
  fetch: app.fetch,
};
