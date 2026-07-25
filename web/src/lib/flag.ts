/** Convertit un code pays ISO-3166-1 alpha-2 en emoji drapeau. */
export function isoToFlag(cc: string | null | undefined): string {
  if (!cc || cc.length !== 2) return "🏳️";
  return cc
    .toUpperCase()
    .replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}
