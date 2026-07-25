/**
 * Traductions FR des messages d'erreur Better-Auth.
 * Cible francophone d'abord (Afrique de l'Ouest). Les clés non traduites
 * retombent sur l'anglais par défaut du framework.
 */
export const FR_ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email ou mot de passe incorrect.",
  USER_ALREADY_EXISTS: "Un compte existe déjà avec cet email.",
  INVALID_EMAIL: "Adresse email invalide.",
  INVALID_PASSWORD: "Mot de passe invalide.",
  PASSWORD_TOO_SHORT: "Le mot de passe est trop court.",
  EMAIL_NOT_VERIFIED: "Adresse email non vérifiée.",
  SESSION_EXPIRED: "Votre session a expiré. Reconnectez-vous.",
  FAILED_TO_CREATE_USER: "Impossible de créer le compte.",
  INVALID_TOKEN: "Lien invalide ou expiré.",
  UNAUTHORIZED: "Authentification requise.",
};
