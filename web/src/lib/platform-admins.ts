/**
 * Admins plateforme partenaires (seed demo + comptes ops).
 * Statistiques / Comparer : les 4. Modération : fes, aspex, afsa (pas octal).
 */
export const PLATFORM_ADMIN_SLUGS = ["octal360", "fes", "aspex", "afsa"] as const;

export const MODERATION_ADMIN_SLUGS = ["fes", "aspex", "afsa"] as const;

export type PlatformAdminSlug = (typeof PLATFORM_ADMIN_SLUGS)[number];
export type ModerationAdminSlug = (typeof MODERATION_ADMIN_SLUGS)[number];

export const PLATFORM_ADMIN_ROLES = ["admin", "asa"] as const;

export function isPlatformAdminRole(role: string | undefined | null): boolean {
  return !!role && (PLATFORM_ADMIN_ROLES as readonly string[]).includes(role);
}

export function canAccessStatsCompare(
  role: string | undefined | null,
  entitySlug: string | undefined | null,
): boolean {
  if (!isPlatformAdminRole(role) || !entitySlug) return false;
  return (PLATFORM_ADMIN_SLUGS as readonly string[]).includes(entitySlug);
}

export function canAccessModeration(
  role: string | undefined | null,
  entitySlug: string | undefined | null,
): boolean {
  if (!isPlatformAdminRole(role) || !entitySlug) return false;
  return (MODERATION_ADMIN_SLUGS as readonly string[]).includes(entitySlug);
}
