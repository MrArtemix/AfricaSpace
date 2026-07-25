/**
 * Rôles d'organisation (scopés à une entité revendiquée).
 *
 *   entity_owner   : owner de l'entité, contrôle total (migrate entity_manager → entity_owner)
 *   entity_admin   : admin (gère membres, invite, settings)
 *   entity_manager : manager (gère contenu, publie)
 *   entity_editor  : éditeur (crée/modifie contenu, pas publish)
 *   entity_viewer  : membre en lecture seule (équipe élargie)
 *
 * Les rôles PLATEFORME (member / reviewer / moderator / admin / asa) sont globaux et
 * gérés par le plugin `admin` via `user.role` — voir `require-platform.ts`.
 */
import {
  adminAc,
  memberAc,
  ownerAc,
} from "better-auth/plugins/organization/access";
import { ac } from "./permissions";
export type { OrgResource } from "./permissions";

/** Owner — contrôle total. */
export const entity_owner = ac.newRole({
  ...ownerAc.statements,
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
});

/** Admin — gère membres, invite, settings. */
export const entity_admin = ac.newRole({
  ...adminAc.statements,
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
});

/** Manager — gère contenu, publie. */
export const entity_manager = ac.newRole({
  ...memberAc.statements,
  entity: ["read", "update"],
  niche: ["read", "update", "publish"],
  mission: ["create", "read", "update", "delete"],
  event: ["create", "read", "update", "delete", "publish"],
  publication: ["create", "read", "update", "delete", "publish"],
  discovery: ["create", "read", "update", "delete", "publish"],
  program: ["create", "read", "update", "delete", "publish"],
  team: ["create", "read", "update", "delete"],
  invite: ["create", "read"],
  settings: ["read"],
});

/** Editor — crée/modifie contenu, pas publish. */
export const entity_editor = ac.newRole({
  ...memberAc.statements,
  entity: ["read"],
  niche: ["read", "update"],
  mission: ["create", "read", "update"],
  event: ["create", "read", "update"],
  publication: ["create", "read", "update"],
  discovery: ["create", "read", "update"],
  program: ["create", "read", "update"],
  team: ["read"],
  invite: ["read"],
  settings: ["read"],
});

/** Viewer — lecture seule. */
export const entity_viewer = ac.newRole({
  ...memberAc.statements,
  entity: ["read"],
  niche: ["read"],
  mission: ["read"],
  event: ["read"],
  publication: ["read"],
  discovery: ["read"],
  program: ["read"],
  team: ["read"],
  invite: ["read"],
  settings: ["read"],
});

export const orgRoles = {
  entity_owner,
  entity_admin,
  entity_manager,
  entity_editor,
  entity_viewer,
};
export type OrgRoleName = keyof typeof orgRoles;
