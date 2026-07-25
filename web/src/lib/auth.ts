/**
 * Client Better-Auth (React). Plugins alignés sur la config serveur :
 * organization, admin, twoFactor (MFA TOTP), magicLink.
 *
 * Rappel (piège connu) : les atoms nanostore de Better-Auth ne se ré-hydratent
 * pas lors d'une navigation SPA. Après signIn/signOut/organization.create,
 * forcer un rechargement complet (`window.location.href = ...`).
 */
import { createAuthClient } from "better-auth/react";
import {
  adminClient,
  inferAdditionalFields,
  magicLinkClient,
  organizationClient,
  twoFactorClient,
} from "better-auth/client/plugins";
import { env } from "./env";

export const authClient = createAuthClient({
  baseURL: env.API_URL,
  plugins: [
    // Champs custom du user (miroir de la config serveur) exposés au client.
    inferAdditionalFields({
      user: {
        locale: { type: "string", required: false },
        country: { type: "string", required: false },
        interests: { type: "string", required: false },
        notificationPrefs: { type: "string", required: false },
      },
    }),
    organizationClient(),
    adminClient(),
    twoFactorClient(),
    magicLinkClient(),
  ],
});

export const {
  useSession,
  signIn,
  signOut,
  signUp,
  organization,
  useActiveOrganization,
  useListOrganizations,
} = authClient;
