/**
 * Tokens d'API publique (F-API). On ne stocke JAMAIS le token en clair :
 * seul son hash SHA-256 est persisté (RM-API-03). Le token brut n'est visible
 * qu'une seule fois, à la création.
 */
import { createHash, randomBytes } from "node:crypto";

/** Génère un token brut public au format `ak_live_<hex>`. */
export function generateApiToken(): string {
  return `ak_live_${randomBytes(24).toString("hex")}`;
}

/** Hash SHA-256 (hex) d'un token — la valeur stockée et recherchée en base. */
export function hashApiToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}
