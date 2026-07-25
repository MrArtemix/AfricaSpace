/**
 * Contrôle d'accès custom (Better-Auth Access Control), scopé à l'organisation.
 *
 * Une « organisation » Better-Auth représente une entité revendiquée : son
 * owner est l'entity_owner. On étend les statements par défaut du plugin
 * `organization` avec nos ressources métier scopées à l'entité.
 *
 * Les prérogatives PLATEFORME (modération, certification ASA, baromètre) ne
 * sont PAS ici : elles relèvent du rôle global `user.role` (voir
 * `middleware/require-platform.ts`).
 *
 * 5 rôles org :
 *   entity_owner   : contrôle total (owner Better-Auth)
 *   entity_admin   : admin (gère membres, invite, settings)
 *   entity_manager : manager (gère contenu, publie)
 *   entity_editor  : éditeur (crée/modifie contenu, pas publish)
 *   entity_viewer  : lecture seule
 */
import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/organization/access";

export const statement = {
  ...defaultStatements,
  entity: ["read", "update"],
  niche: ["read", "update", "publish"],
  mission: ["create", "read", "update", "delete"],
  event: ["create", "read", "update", "delete", "publish"],
  publication: ["create", "read", "update", "delete", "publish"],
  discovery: ["create", "read", "update", "delete", "publish"],
  program: ["create", "read", "update", "delete", "publish"],
  team: ["create", "read", "update", "delete"],
  invite: ["create", "read", "delete"],
  settings: ["read", "update"],
  contactRequest: ["read", "update"],
} as const;

export const ac = createAccessControl(statement);

export type Statement = typeof statement;
export type OrgResource = keyof typeof statement;
