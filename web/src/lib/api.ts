/**
 * Client RPC Hono type-safe. `api.<route>.$get(...)` est typé depuis le back
 * via `AppType` (import de type uniquement, aucun code serveur embarqué).
 * `credentials: "include"` pour envoyer les cookies de session Better-Auth.
 */
import { hc } from "hono/client";
import type { AppType } from "@africaspace/api-types";
import { env } from "./env";

export const api = hc<AppType>(env.API_URL, {
  init: { credentials: "include" },
});
