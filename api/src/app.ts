/**
 * App Hono. Source du `AppType` exporté en bas pour le client RPC type-safe.
 *
 * Ordre critique :
 *   1. CORS (avec credentials) AVANT le auth handler
 *   2. Mount Better-Auth handler sur /api/auth/*
 *   3. Session middleware (lecture user/session)
 *   4. Routes métier
 *   5. Error handler global
 */
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import { auth, type Session } from "./auth";
import { env } from "./env";
import { errorHandler } from "./middleware/error";
import { sessionMiddleware } from "./middleware/session";
import { apiTokensRoutes } from "./routes/api-tokens";
import { barometreRoutes } from "./routes/barometre";
import { claimsRoutes } from "./routes/claims";
import { contactRequestsRoutes } from "./routes/contact-requests";
import { discoveriesRoutes } from "./routes/discoveries";
import { entitiesRoutes } from "./routes/entities";
import { entityFollowersRoutes } from "./routes/entity-followers";
import { entityRequestsRoutes } from "./routes/entity-requests";
import { eventsRoutes } from "./routes/events";
import { feedRoutes } from "./routes/feed";
import { meRoutes } from "./routes/me";
import { nicheRoutes } from "./routes/niche";
import { notificationsRoutes } from "./routes/notifications";
import { programsRoutes } from "./routes/programs";
import { publicationsRoutes } from "./routes/publications";
import { publicV1Routes } from "./routes/public-v1";
import { sitemapRoutes } from "./routes/sitemap";
import { adminRoutes } from "./routes/admin";
import { governanceRoutes } from "./routes/governance";
import { missionsRoutes } from "./routes/missions";
import { teamMembersRoutes } from "./routes/team-members";
import { aspexRoutes } from "./routes/aspex";
import { octalRoutes } from "./routes/octal";
import { pulseRoutes } from "./routes/pulse";
import { uploadRoutes } from "./routes/upload";

type Variables = {
  user: Session["user"] | null;
  session: Session["session"] | null;
};

export const app = new Hono<{ Variables: Variables }>()
  .use(secureHeaders())
  .use(logger())
  .use(
    "*",
    cors({
      origin: env.ALLOWED_ORIGINS,
      credentials: true,
      allowHeaders: ["Content-Type", "Authorization"],
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      exposeHeaders: ["Content-Length"],
      maxAge: 600,
    }),
  )
  .on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw))
  .use("*", sessionMiddleware)
  .get("/health", (c) => c.json({ ok: true, ts: new Date().toISOString() }))
  .route("/entities", entitiesRoutes)
  .route("/claims", claimsRoutes)
  .route("/entity-requests", entityRequestsRoutes)
  .route("/events", eventsRoutes)
  .route("/barometre", barometreRoutes)
  .route("/pulse", pulseRoutes)
  .route("/api-tokens", apiTokensRoutes)
  .route("/niche", nicheRoutes)
  .route("/notifications", notificationsRoutes)
  .route("/publications", publicationsRoutes)
  .route("/discoveries", discoveriesRoutes)
  .route("/programs", programsRoutes)
  .route("/contact-requests", contactRequestsRoutes)
  .route("/", entityFollowersRoutes)
  .route("/", feedRoutes)
  .route("/", teamMembersRoutes)
  .route("/", missionsRoutes)
  .route("/aspex", aspexRoutes)
  .route("/admin", adminRoutes)
  .route("/admin/governance", governanceRoutes)
  .route("/octal", octalRoutes)
  .route("/upload", uploadRoutes)
  .route("/api/v1", publicV1Routes)
  .route("/me", meRoutes)
  .route("/", sitemapRoutes)
  .onError(errorHandler);

export type AppType = typeof app;
