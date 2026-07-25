/**
 * IDs nanoid 21 caractères, préfixés par ressource (comme Stripe).
 * Lisibles dans les logs, non séquentiels, sûrs pour les URLs.
 */
import { customAlphabet } from "nanoid";

const alphabet =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const gen = customAlphabet(alphabet, 21);

export const PREFIXES = {
  entity: "ent",
  claim: "clm",
  nicheVersion: "nvr",
  mission: "msn",
  event: "evt",
  metric: "bmt",
  apiToken: "tok",
  notification: "ntf",
  outbox: "obx",
  teamMember: "tm",
  publication: "pub",
  discovery: "dsc",
  program: "prg",
  contactRequest: "ctr",
  entityFollower: "efw",
  contentLike: "clk",
  contentBookmark: "cbm",
  auditLog: "alg",
  newsletterLog: "nlw",
  eventNotification: "env",
  entityRequest: "erq",
  upload: "upl",
} as const;

type Resource = keyof typeof PREFIXES;

export const newId = (resource: Resource): string =>
  `${PREFIXES[resource]}_${gen()}`;
