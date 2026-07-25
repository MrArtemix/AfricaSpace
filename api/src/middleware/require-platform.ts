/**
 * Garde de rôle plateforme (global, hors organisation) : modération,
 * certification ASA, gestion du baromètre, administration.
 *
 * Le rôle global est porté par `user.role` (plugin `admin` de Better-Auth) :
 *   member < reviewer < moderator < admin < asa (asa = admin + prérogatives AfSA).
 */
import { createMiddleware } from "hono/factory";
import { forbidden, unauthorized } from "../lib/errors";
import type { AuthedVars } from "./require-auth";

export type PlatformRole = "member" | "reviewer" | "moderator" | "admin" | "asa";

export function requirePlatformRole(...allowed: PlatformRole[]) {
  return createMiddleware<{ Variables: AuthedVars }>(async (c, next) => {
    const user = c.get("user");
    if (!user) throw unauthorized();
    const role = ((user as { role?: string }).role ?? "member") as PlatformRole;
    if (!allowed.includes(role))
      throw forbidden("Rôle plateforme insuffisant.");
    await next();
  });
}

/**
 * Garde MFA obligatoire pour les rôles sensibles (admin, asa).
 * Vérifie que l'utilisateur a le twoFactorEnabled à true.
 */
export function requireMfa() {
  return createMiddleware<{ Variables: AuthedVars }>(async (c, next) => {
    const user = c.get("user");
    if (!user) throw unauthorized();
    const twoFactorEnabled = (user as { twoFactorEnabled?: boolean }).twoFactorEnabled ?? false;
    if (!twoFactorEnabled)
      throw forbidden("L'authentification à deux facteurs est requise pour cette action.");
    await next();
  });
}
