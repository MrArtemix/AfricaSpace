/**
 * Contrôle d'accès PLATEFORME (global, hors organisation) pour le plugin
 * `admin` de Better-Auth. Porté par `user.role`.
 *
 * 5 rôles globaux :
 *   member    : utilisateur inscrit standard (défaut).
 *   reviewer  : examine les claims/registers, modère les contenus. Pas de
 *               certification ni de gestion utilisateurs.
 *   moderator : approuve/rejette les contenus communautaires, voit les
 *               entités non vérifiées.
 *   admin     : administration complète (utilisateurs, rôles, validation des
 *               revendications, config, baromètre, certification).
 *   asa       : équivalent admin + prérogatives exclusives de l'Agence Spatiale
 *               Africaine (attribution du label ASA, tableaux de bord).
 */
import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
} from "better-auth/plugins/admin/access";

export const platformStatement = {
  ...defaultStatements,
  entity: ["verify", "certify"],
  moderation: ["review"],
  barometre: ["update"],
} as const;

export const platformAc = createAccessControl(platformStatement);

export const member = platformAc.newRole({});

export const reviewer = platformAc.newRole({
  entity: ["verify"],
  moderation: ["review"],
});

export const moderator = platformAc.newRole({
  entity: ["verify"],
  moderation: ["review"],
});

export const admin_role = platformAc.newRole({
  ...adminAc.statements,
  entity: ["verify", "certify"],
  moderation: ["review"],
  barometre: ["update"],
});

export const asa = platformAc.newRole({
  ...adminAc.statements,
  entity: ["verify", "certify"],
  moderation: ["review"],
  barometre: ["update"],
});

export const platformRoles = {
  member,
  reviewer,
  moderator,
  admin: admin_role,
  asa,
};

export type PlatformRoleName = keyof typeof platformRoles;
