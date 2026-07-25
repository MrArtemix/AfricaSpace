/**
 * Surface de types partagée avec le front (`web`). N'exporte QUE des types :
 * aucun code serveur n'est embarqué (les `import type` sont effacés au build).
 * Le front consomme `AppType` via le client RPC Hono `hc<AppType>`.
 */
export type { AppType } from "../../../src/app";
export type { Auth, Session } from "../../../src/auth";
export type { OrgRoleName } from "../../../src/auth/roles";
export type { PlatformRoleName } from "../../../src/auth/platform";
