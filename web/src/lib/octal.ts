import { env } from "./env";

const API = env.API_URL;

/**
 * Helper fetch pour les endpoints de la console Octal (`/octal/*`).
 * Envoie les cookies de session et applique le Content-Type JSON quand un body
 * est présent. Lève une erreur si la réponse n'est pas 2xx.
 */
export async function octalFetch<T = unknown>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) throw new Error(`Octal API ${path}: ${res.status}`);
  return res.json() as Promise<T>;
}
