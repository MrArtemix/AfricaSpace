/**
 * Variables d'environnement front. Inlinées au BUILD par Vite (préfixe VITE_).
 * On throw tôt si elles manquent, pour éviter des bugs silencieux en prod.
 */
function required(value: string | undefined, name: string): string {
  if (!value) throw new Error(`Variable d'environnement manquante : ${name}`);
  return value;
}

export const env = {
  API_URL: required(import.meta.env.VITE_API_URL, "VITE_API_URL"),
  APP_URL: required(import.meta.env.VITE_APP_URL, "VITE_APP_URL"),
};
