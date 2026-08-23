/**
 * Schéma métier Africa Space.
 *
 * Le schéma auth (`auth.ts`) est GÉNÉRÉ par Better-Auth — ne pas l'éditer.
 * Après toute modif ici : `bun run db:generate && bun run db:migrate`.
 *
 * Colonnes/index custom hors Drizzle (tsvector généré, GIST, GIN) : voir
 * `drizzle/sql/postlude.sql`.
 */
import {
  bigint,
  boolean,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { geography } from "../types/geography";
import { organization, user } from "./auth";
import {
  apexCampaignStatus,
  apexCampaignTarget,
  apexContactStatus,
  apexContactType,
  apexLabStatus,
  apexMatchmakingStatus,
  apexParticipantRole,
  apexParticipantStatus,
  apexPresentationStatus,
  claimStatus,
  contactRequestStatus,
  discoveryType,
  entityRequestType,
  entityType,
  eventType,
  moderationStatus,
  notificationChannel,
  notificationStatus,
  plan,
  programDomain,
  programStatus,
  publicationType,
  publisherType,
  sector,
} from "./enums";

/**
 * Entité spatiale — cœur de l'annuaire (F-ANN).
 * La colonne `search_vector` (tsvector généré) est ajoutée en postlude.
 */
export const entity = pgTable("entity", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  acronym: text("acronym"),
  country: text("country").notNull(), // ISO-3166-1 alpha-2
  continent: text("continent"), // "Africa", "Europe"... (RM-CARTE-08)
  type: entityType("type").notNull(),
  sectors: sector("sectors").array().notNull().default([]),
  languages: text("languages").array().notNull().default([]),

  shortBio: text("short_bio"), // <= 100 car, affiché dans les cartes/popups
  description: text("description"), // <= 2000 car, riche

  logoUrl: text("logo_url"),
  bannerUrl: text("banner_url"),
  foundedYear: integer("founded_year"),
  staff: integer("staff"),
  budget: text("budget"), // ex. "426 MUSD" (format libre)

  website: text("website"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  address: text("address"),
  socialLinks: jsonb("social_links").notNull().default({}), // RM-ANN-14

  // ── Nouveaux champs profil (Phase 2) ──
  photos: text("photos").array().notNull().default([]),
  expertiseDomains: text("expertise_domains").array().notNull().default([]),
  technologies: text("technologies").array().notNull().default([]),
  cities: text("cities").array().notNull().default([]),
  linkedinUrl: text("linkedin_url"),
  twitterUrl: text("twitter_url"),
  projects: jsonb("projects").notNull().default([]), // [{title, description, year}]
  satellites: jsonb("satellites").notNull().default([]), // [{name, launchYear, status}]
  awards: text("awards").array().notNull().default([]),
  funding: jsonb("funding").notNull().default([]), // [{amount, year, source}]
  partners: text("partners").array().notNull().default([]),

  coordinates: geography("Point")("coordinates"),
  showCoordinates: boolean("show_coordinates").notNull().default(false), // RM-ANN-13

  verified: boolean("verified").notNull().default(false), // RM-ANN-02
  asaCertified: boolean("asa_certified").notNull().default(false), // RM-ANN-12
  plan: plan("plan").notNull().default("free"),

  // Admin: suspension / archivage
  suspendedAt: timestamp("suspended_at", { withTimezone: true }),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  suspensionReason: text("suspension_reason"),

  // Organisation Better-Auth liée après revendication (F-ANN-04). Null = non revendiquée.
  organizationId: text("organization_id").references(() => organization.id, {
    onDelete: "set null",
  }),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Missions rattachées à une entité (affichées sur la fiche, F-ANN-03). */
export const mission = pgTable("mission", {
  id: text("id").primaryKey(),
  entityId: text("entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  status: text("status"), // planned / active / completed (libre en V1)
  startDate: timestamp("start_date", { withTimezone: true }),
  endDate: timestamp("end_date", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Demande d'inscription ou de revendication d'entité. */
export const entityRequest = pgTable("entity_request", {
  id: text("id").primaryKey(),
  type: entityRequestType("type").notNull(),
  
  // Si revendication (claim), ID de l'entité ciblée
  entityId: text("entity_id").references(() => entity.id, { onDelete: "cascade" }),
  
  // Données de l'organisation / entité demandée
  name: text("name").notNull(), // Nom de l'entité
  email: text("email").notNull(), // Email de l'organisation
  country: text("country"), // ISO code
  entityType: entityType("entity_type"), // Type d'entité
  sectors: sector("sectors").array().notNull().default([]),
  
  // Informations sur le contact / demandeur
  fullName: text("full_name").notNull(), // Nom complet de la personne de contact
  contactRole: text("contact_role"), // Rôle au sein de l'organisation
  justification: text("justification").notNull(), // Message de justification
  documentUrl: text("document_url"), // Document de présentation de l'organisation (S3/R2)
  logoUrl: text("logo_url"), // Logo de l'organisation
  bannerUrl: text("banner_url"), // Image de couverture / bannière
  
  // Suivi de modération
  status: claimStatus("status").notNull().default("pending"), // pending / approved / rejected
  rejectionReason: text("rejection_reason"),
  reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Demande de revendication d'une fiche entité (F-ANN-04). */
export const entityClaim = pgTable("entity_claim", {
  id: text("id").primaryKey(),
  entityId: text("entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  status: claimStatus("status").notNull().default("pending"),
  fullName: text("full_name").notNull(),
  contactRole: text("contact_role"), // fonction du demandeur dans l'entité
  justification: text("justification").notNull(), // 100..1000 car
  documentUrl: text("document_url"), // justificatif R2 (bucket privé)
  rejectionReason: text("rejection_reason"),
  reviewedBy: text("reviewed_by").references(() => user.id, {
    onDelete: "set null",
  }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Instantané publié d'une niche, pour le versionnage (F-ANN-05, 10 derniers). */
export const nicheVersion = pgTable("niche_version", {
  id: text("id").primaryKey(),
  entityId: text("entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  snapshot: jsonb("snapshot").notNull(),
  publishedBy: text("published_by").references(() => user.id, {
    onDelete: "set null",
  }),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Événement du calendrier spatial (F-EVT).
 * La `phase` (avant/pendant/après) est CALCULÉE À LA LECTURE à partir de
 * start_date/end_date — pas de colonne stockée (voir plan §1).
 */
export const event = pgTable("event", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  type: eventType("type").notNull(),
  description: text("description"),
  startDate: timestamp("start_date", { withTimezone: true }).notNull(),
  endDate: timestamp("end_date", { withTimezone: true }),
  location: text("location"),
  isVirtual: boolean("is_virtual").notNull().default(false),
  liveUrl: text("live_url"),
  coordinates: geography("Point")("coordinates"),
  publisher: publisherType("publisher").notNull().default("entity"),
  status: moderationStatus("status").notNull().default("approved"),
  entityId: text("entity_id").references(() => entity.id, {
    onDelete: "set null",
  }),
  organizer: text("organizer"),
  lang: text("lang").notNull().default("fr"),
  imageUrl: text("image_url"),
  registrationUrl: text("registration_url"),
  tags: text("tags").array().notNull().default([]),
  createdBy: text("created_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Métriques du baromètre spatial africain (F-ASA-03), saisie manuelle admin/asa. */
export const barometreMetric = pgTable("barometre_metric", {
  key: text("key").primaryKey(), // ex. "satellites_active", "gov_budget_musd"
  value: text("value").notNull(),
  label: text("label"),
  unit: text("unit"),
  updatedBy: text("updated_by").references(() => user.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Token d'API publique (F-API-01). Seul le hash SHA-256 est stocké (RM-API-03). */
export const apiToken = pgTable("api_token", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  plan: plan("plan").notNull().default("free"),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), // 90 j
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Compteur de requêtes API par fenêtre glissante horaire (F-API-02). */
export const apiUsageCounter = pgTable(
  "api_usage_counter",
  {
    tokenId: text("token_id")
      .notNull()
      .references(() => apiToken.id, { onDelete: "cascade" }),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => ({ pk: primaryKey({ columns: [t.tokenId, t.windowStart] }) }),
);

/** Notification émise à un utilisateur (F-NOTIF). */
export const notification = pgTable("notification", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // ex. "launch_alert", "claim_update"
  channel: notificationChannel("channel").notNull().default("in_app"),
  status: notificationStatus("status").notNull().default("pending"),
  title: text("title").notNull(),
  body: text("body"),
  url: text("url"),
  payload: jsonb("payload"),
  readAt: timestamp("read_at", { withTimezone: true }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Outbox transactionnel : on INSERT ici dans la même transaction que
 * l'opération métier ; un dispatcher pousse ensuite vers pg-boss (emails,
 * push, indexation). Garantit qu'aucun job n'existe sans sa donnée.
 */
export const outbox = pgTable("outbox", {
  id: text("id").primaryKey(),
  topic: text("topic").notNull(),
  payload: jsonb("payload").notNull(),
  attempts: integer("attempts").notNull().default(0),
  dispatchedAt: timestamp("dispatched_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── TABLES MÉTIER ──────────────────────────────────────────────

/** Membres de l'équipe d'une entité (F-ENTITY-LEADERS). */
export const teamMember = pgTable("team_member", {
  id: text("id").primaryKey(),
  entityId: text("entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  title: text("title"),
  bio: text("bio"),
  photoUrl: text("photo_url"),
  email: text("email"),
  phone: text("phone"),
  socialLinks: jsonb("social_links").notNull().default({}),
  order: integer("order").notNull().default(0),
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Publications d'une entité (F-PUB). */
export const publication = pgTable("publication", {
  id: text("id").primaryKey(),
  entityId: text("entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  type: publicationType("type").notNull(),
  summary: text("summary"),
  content: text("content"),
  author: text("author"),
  imageUrl: text("image_url"),
  lang: text("lang").notNull().default("fr"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  status: moderationStatus("status").notNull().default("approved"),
  likeCount: integer("like_count").notNull().default(0),
  metadata: jsonb("metadata"),
  createdBy: text("created_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Découvertes d'une entité (F-DIS). */
export const discovery = pgTable("discovery", {
  id: text("id").primaryKey(),
  entityId: text("entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  type: discoveryType("type").notNull(),
  domain: text("domain").notNull(),
  summary: text("summary"),
  content: text("content"),
  imageUrl: text("image_url"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  status: moderationStatus("status").notNull().default("approved"),
  likeCount: integer("like_count").notNull().default(0),
  createdBy: text("created_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Programmes spatiaux d'une entité (F-PRG). */
export const program = pgTable("program", {
  id: text("id").primaryKey(),
  entityId: text("entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  domain: programDomain("domain").notNull(),
  status: programStatus("status").notNull().default("planned"),
  summary: text("summary"),
  content: text("content"),
  imageUrl: text("image_url"),
  startDate: timestamp("start_date", { withTimezone: true }),
  endDate: timestamp("end_date", { withTimezone: true }),
  budget: text("budget"),
  /** Pays impliqués dans ce programme (codes ISO-3166-1 alpha-2). */
  countries: text("countries").array().notNull().default([]),
  /** Indique si ce programme est mis en avant sur la page liste. */
  featured: boolean("featured").notNull().default(false),
  /**
   * Objectifs / défis visés.
   * [{ label: string, description?: string, icon?: string }]
   */
  objectives: jsonb("objectives").notNull().default([]),
  /**
   * Impacts / apports concrets mesurables.
   * [{ metric: string, value: string, unit?: string, icon?: string, description?: string }]
   */
  impacts: jsonb("impacts").notNull().default([]),
  /**
   * Analytics / métriques de progression en temps réel.
   * [{ label: string, value: number, max?: number, unit?: string, color?: string }]
   */
  analytics: jsonb("analytics").notNull().default([]),
  /**
   * Technologies clés du programme.
   * [{ name: string, category?: string, description?: string }]
   */
  technologies: jsonb("technologies").notNull().default([]),
  /**
   * Documents publics liés au programme.
   * [{ title: string, type: string, url: string, date?: string, language?: string }]
   */
  documents: jsonb("documents").notNull().default([]),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  moderationStatus: moderationStatus("moderation_status").notNull().default("approved"),
  createdBy: text("created_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Partenaires d'un programme spatial (F-PRG-PARTNER).
 * Ex : ESA, Banque Africaine de Développement, CNES…
 */
export const programPartner = pgTable("program_partner", {
  id: text("id").primaryKey(),
  programId: text("program_id")
    .notNull()
    .references(() => program.id, { onDelete: "cascade" }),
  /** Nom du partenaire (ex. "European Space Agency") */
  name: text("name").notNull(),
  /** Acronyme optionnel (ex. "ESA") */
  acronym: text("acronym"),
  /** Type : institution, agence, bailleur, industrie, université */
  type: text("type").notNull().default("institution"),
  /** Pays du partenaire (ISO-3166-1 alpha-2) */
  country: text("country"),
  /** URL du logo */
  logoUrl: text("logo_url"),
  /** URL du site web */
  websiteUrl: text("website_url"),
  /** Lien vers une entité de l'annuaire si existante */
  entityId: text("entity_id").references(() => entity.id, {
    onDelete: "set null",
  }),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Jalons / milestones d'un programme spatial (F-PRG-MILESTONE).
 * Chronologie structurée : lancement, mise en orbite, fin de mission…
 */
export const programMilestone = pgTable("program_milestone", {
  id: text("id").primaryKey(),
  programId: text("program_id")
    .notNull()
    .references(() => program.id, { onDelete: "cascade" }),
  /** Titre court du jalon (ex. "Lancement orbital") */
  title: text("title").notNull(),
  /** Description détaillée optionnelle */
  description: text("description"),
  /** Date planifiée ou effective */
  date: timestamp("date", { withTimezone: true }).notNull(),
  /** true = jalon déjà accompli */
  achieved: boolean("achieved").notNull().default(false),
  /** Icône ou type : launch, orbit, milestone, award, data, completed */
  icon: text("icon").notNull().default("milestone"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Demandes de contact entre entités et utilisateurs (F-CONTACT). */
export const contactRequest = pgTable("contact_request", {
  id: text("id").primaryKey(),
  senderId: text("sender_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  senderEntityId: text("sender_entity_id").references(() => entity.id, {
    onDelete: "set null",
  }),
  recipientEntityId: text("recipient_entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  recipientUserId: text("recipient_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: contactRequestStatus("status").notNull().default("pending"),
  autoApproved: boolean("auto_approved").notNull().default(false),
  reviewedBy: text("reviewed_by").references(() => user.id, {
    onDelete: "set null",
  }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Abonnements d'utilisateurs à des entités (F-NOTIF). */
export const entityFollower = pgTable(
  "entity_follower",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    entityId: text("entity_id")
      .notNull()
      .references(() => entity.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    userEntityUnique: { unique: [t.userId, t.entityId] },
  }),
);

/** Likes sur contenus (publications, découvertes). */
export const contentLike = pgTable(
  "content_like",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    contentType: text("content_type").notNull(),
    contentId: text("content_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    userContentUnique: { unique: [t.userId, t.contentType, t.contentId] },
  }),
);

/** Bookmarks / sauvegardes de contenus. */
export const contentBookmark = pgTable(
  "content_bookmark",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    contentType: text("content_type").notNull(),
    contentId: text("content_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    userContentUnique: { unique: [t.userId, t.contentType, t.contentId] },
  }),
);

/** Préférences utilisateur (F-AUTH-02, F-NOTIF). */
export const userPreference = pgTable("user_preference", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  emailNotifications: boolean("email_notifications").notNull().default(true),
  pushNotifications: boolean("push_notifications").notNull().default(true),
  launchAlerts: boolean("launch_alerts").notNull().default(true),
  entityUpdates: boolean("entity_updates").notNull().default(true),
  marketingEmails: boolean("marketing_emails").notNull().default(false),
  theme: text("theme").notNull().default("dark"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Journal d'audit admin (F-ADMIN-10). */
export const auditLog = pgTable("audit_log", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id"),
  changes: jsonb("changes"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Log d'envoi newsletter (F-NEWSLETTER). */
export const newsletterLog = pgTable(
  "newsletter_log",
  {
    id: text("id").primaryKey(),
    weekStart: timestamp("week_start", { withTimezone: true }).notNull(),
    weekEnd: timestamp("week_end", { withTimezone: true }).notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
    recipientCount: integer("recipient_count").notNull(),
    openCount: integer("open_count").notNull().default(0),
    clickCount: integer("click_count").notNull().default(0),
    unsubscribeCount: integer("unsubscribe_count").notNull().default(0),
    status: text("status").notNull().default("sent"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    weekUnique: { unique: [t.weekStart, t.weekEnd] },
  }),
);

/** Notifications d'événements aux entités (F-EVT-03). */
export const eventNotification = pgTable(
  "event_notification",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => event.id, { onDelete: "cascade" }),
    entityId: text("entity_id")
      .notNull()
      .references(() => entity.id, { onDelete: "cascade" }),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
    openedAt: timestamp("opened_at", { withTimezone: true }),
    clickedAt: timestamp("clicked_at", { withTimezone: true }),
  },
  (t) => ({
    eventEntityUnique: { unique: [t.eventId, t.entityId] },
  }),
);

// ─── TABLES ASPEX (B2B/B2G) ─────────────────────────────────────

/** Contacts ASPEX B2B/B2G. */
export const apexContact = pgTable("apex_contact", {
  id: text("id").primaryKey(),
  type: apexContactType("type").notNull(),
  sourceEntityId: text("source_entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  targetEntityId: text("target_entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(),
  status: apexContactStatus("status").notNull().default("pending"),
  notes: text("notes"),
  lastContactAt: timestamp("last_contact_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Sessions de matchmaking ASPEX. */
export const apexMatchmaking = pgTable("apex_matchmaking", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  date: timestamp("date", { withTimezone: true }).notNull(),
  location: text("location").notNull(),
  maxParticipants: integer("max_participants"),
  status: apexMatchmakingStatus("status").notNull().default("planned"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Participants aux sessions de matchmaking ASPEX. */
export const apexMatchmakingParticipant = pgTable(
  "apex_matchmaking_participant",
  {
    id: text("id").primaryKey(),
    matchmakingId: text("matchmaking_id")
      .notNull()
      .references(() => apexMatchmaking.id, { onDelete: "cascade" }),
    entityId: text("entity_id")
      .notNull()
      .references(() => entity.id, { onDelete: "cascade" }),
    status: apexParticipantStatus("status").notNull().default("registered"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    matchmakingEntityUnique: { unique: [t.matchmakingId, t.entityId] },
  }),
);

/** Campagnes email ASPEX. */
export const apexCampaign = pgTable("apex_campaign", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  targetType: apexCampaignTarget("target_type").notNull(),
  targetEntityIds: jsonb("target_entity_ids").notNull().default([]),
  status: apexCampaignStatus("status").notNull().default("draft"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  openRate: integer("open_rate"),
  clickRate: integer("click_rate"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Entités ciblées par une campagne ASPEX. */
export const apexCampaignEntity = pgTable(
  "apex_campaign_entity",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => apexCampaign.id, { onDelete: "cascade" }),
    entityId: text("entity_id")
      .notNull()
      .references(() => entity.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    campaignEntityUnique: { unique: [t.campaignId, t.entityId] },
  }),
);

/** Labs d'innovation ASPEX. */
export const apexLab = pgTable("apex_lab", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  date: timestamp("date", { withTimezone: true }).notNull(),
  location: text("location").notNull(),
  maxProjects: integer("max_projects"),
  maxInvestors: integer("max_investors"),
  status: apexLabStatus("status").notNull().default("planned"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Participants aux labs ASPEX. */
export const apexLabParticipant = pgTable(
  "apex_lab_participant",
  {
    id: text("id").primaryKey(),
    labId: text("lab_id")
      .notNull()
      .references(() => apexLab.id, { onDelete: "cascade" }),
    entityId: text("entity_id")
      .notNull()
      .references(() => entity.id, { onDelete: "cascade" }),
    role: apexParticipantRole("role").notNull(),
    status: apexParticipantStatus("status").notNull().default("registered"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    labEntityUnique: { unique: [t.labId, t.entityId] },
  }),
);

/** Présentations ASPEX. */
export const apexPresentation = pgTable("apex_presentation", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  projectId: text("project_id"),
  entityId: text("entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  date: timestamp("date", { withTimezone: true }).notNull(),
  audience: text("audience").notNull(),
  status: apexPresentationStatus("status").notNull().default("planned"),
  materials: jsonb("materials").notNull().default({}),
  feedback: text("feedback"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── PLATFORM GOVERNANCE ─────────────────────────────────────

/** Configuration clé-valeur de la plateforme (secteurs, tags, annonces, etc.). */
export const platformConfig = pgTable("platform_config", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedBy: text("updated_by").references(() => user.id),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Entités en vedette mises en avant sur la page d'accueil. */
export const featuredEntity = pgTable("featured_entity", {
  id: text("id").primaryKey(),
  entityId: text("entity_id")
    .notNull()
    .references(() => entity.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
  addedBy: text("added_by").references(() => user.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Signalements de contenu par les utilisateurs. */
export const contentReport = pgTable("content_report", {
  id: text("id").primaryKey(),
  reporterId: text("reporter_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  targetType: text("target_type").notNull(), // 'publication', 'discovery', 'program', 'entity'
  targetId: text("target_id").notNull(),
  reason: text("reason").notNull(), // 'spam', 'inappropriate', 'fake', 'other'
  description: text("description"),
  status: text("status").notNull().default("pending"), // 'pending', 'reviewed', 'resolved', 'dismissed'
  reviewedBy: text("reviewed_by").references(() => user.id),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  resolutionNote: text("resolution_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
