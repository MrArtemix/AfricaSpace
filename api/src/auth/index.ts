/**
 * Configuration Better-Auth (instance serveur).
 *
 * Ce fichier est la **source de vérité du schéma auth** : la CLI
 * `@better-auth/cli generate` le lit pour produire `src/db/schema/auth.ts`.
 * Après toute modif de plugin / additionalField :
 *   bun run auth:generate && bun run db:generate && bun run db:migrate
 *
 * Plugins V1 :
 *   - organization : une organisation = une entité (multi-tenant)
 *   - magicLink    : connexion sans mot de passe (sign-in only, disableSignUp)
 *   - admin        : rôles plateforme globaux (member/moderator/admin/asa)
 *   - twoFactor    : MFA TOTP pour les rôles privilégiés (F-AUTH-03)
 *   - i18n         : messages d'erreur FR par défaut
 *
 * Org-first : disableSignUp sur email/password, magic link et Google.
 * Les users sont provisionnés via approve register/claim ou invitation org.
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, magicLink, organization, twoFactor } from "better-auth/plugins";
import { i18n } from "@better-auth/i18n";
import { db } from "../db";
import { env, isProd } from "../env";
import { ac } from "./permissions";
import { orgRoles } from "./roles";
import { platformAc, platformRoles } from "./platform";
import { sessionCreateBefore } from "./hooks";
import { FR_ERRORS } from "./i18n";
import { sendMagicLinkEmail, sendResetPasswordEmail } from "../lib/mailer";

const googleConfigured = !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  appName: "Africa Space",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,

  database: drizzleAdapter(db, { provider: "pg", usePlural: false }),

  emailAndPassword: {
    enabled: true,
    // Org-first : pas d'inscription individuelle (provisioning via approve/invite).
    disableSignUp: true,
    requireEmailVerification: false, // V1 : magic link privilégié
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => {
      await sendResetPasswordEmail(user.email, url);
    },
    resetPasswordTokenExpiresIn: 60 * 60,
  },

  socialProviders: googleConfigured
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID!,
          clientSecret: env.GOOGLE_CLIENT_SECRET!,
          disableSignUp: true,
        },
      }
    : undefined,

  user: {
    additionalFields: {
      // Langue préférée de l'utilisateur (FR par défaut, EN à la démo).
      locale: { type: "string", required: false, defaultValue: "fr" },
      // Préférences de notification (jsonb stringifié) — F-NOTIF.
      notificationPrefs: { type: "string", required: false },
      // Pays et centres d'intérêt collectés à l'onboarding (F-AUTH-01).
      country: { type: "string", required: false },
      interests: { type: "string", required: false },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },

  advanced: {
    crossSubDomainCookies:
      isProd && env.COOKIE_DOMAIN
        ? { enabled: true, domain: env.COOKIE_DOMAIN }
        : { enabled: false },
    defaultCookieAttributes: isProd
      ? { sameSite: "none", secure: true, partitioned: true }
      : { sameSite: "lax", secure: false },
  },

  trustedOrigins: env.ALLOWED_ORIGINS,

  databaseHooks: {
    session: { create: { before: sessionCreateBefore } },
  },

  plugins: [
    organization({
      ac,
      roles: orgRoles,
      // Orgs créées uniquement après approbation admin (register/claim).
      allowUserToCreateOrganization: false,
      creatorRole: "entity_manager",
      membershipLimit: 100,
      invitationExpiresIn: 60 * 60 * 24 * 7,
      schema: {
        organization: {
          additionalFields: {
            entityId: { type: "string", required: false },
            plan: { type: "string", required: false, defaultValue: "free" },
          },
        },
      },
    }),

    magicLink({
      // Refuse la création implicite d'utilisateur (sign-in only).
      disableSignUp: true,
      sendMagicLink: async ({ email, url }) => {
        await sendMagicLinkEmail(email, url);
      },
    }),

    // Rôles plateforme globaux. admin/asa = super-admins de la plateforme.
    admin({
      ac: platformAc,
      roles: platformRoles,
      defaultRole: "member",
      adminRoles: ["admin", "asa"],
    }),

    // MFA TOTP + codes de récupération (F-AUTH-03).
    twoFactor({
      issuer: "Africa Space",
    }),

    i18n({
      defaultLocale: "fr",
      detection: ["cookie", "header"],
      localeCookie: "locale",
      translations: { fr: FR_ERRORS },
    }),
  ],
});

export type Auth = typeof auth;
export type Session = typeof auth.$Infer.Session;
