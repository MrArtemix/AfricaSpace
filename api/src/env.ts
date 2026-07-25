/**
 * Parsing centralisé des variables d'environnement via Zod.
 * Aucune autre partie du code ne doit lire `process.env` directement.
 */
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),

  // DB
  DATABASE_URL: z.string().url(),

  // Better-Auth
  BETTER_AUTH_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  COOKIE_DOMAIN: z.string().optional().default(""),

  // CORS
  ALLOWED_ORIGINS: z
    .string()
    .default("")
    .transform((s) =>
      s
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean),
    ),
  FRONTEND_URL: z.string().url().optional(),

  // Google OAuth (F-AUTH-01). Optionnels : sans clés, seul le Magic Link
  // est proposé côté UI.
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),

  // Storage S3 / R2 / MinIO
  S3_ENDPOINT: z.string().url(),
  S3_REGION: z.string().default("auto"),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  S3_FORCE_PATH_STYLE: z
    .string()
    .default("false")
    .transform((s) => s === "true"),
  S3_PUBLIC_URL: z.string().url(),

  // Mail (Resend). Sans clé, le mailer retombe sur un log (dev).
  RESEND_API_KEY: z.string().optional(),
  MAIL_FROM: z.string().email().optional(),

  // Queue
  PG_BOSS_SCHEMA: z.string().default("pgboss"),

  // Notifications push web (OneSignal, F-NOTIF-01). Optionnels en dev.
  ONESIGNAL_APP_ID: z.string().optional(),
  ONESIGNAL_API_KEY: z.string().optional(),
});

export type Env = z.infer<typeof EnvSchema>;

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Variables d'environnement invalides :");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env: Env = parsed.data;
export const isProd = env.NODE_ENV === "production";
export const isDev = env.NODE_ENV === "development";
