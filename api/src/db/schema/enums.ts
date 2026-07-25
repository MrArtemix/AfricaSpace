import { pgEnum } from "drizzle-orm/pg-core";

/** Type d'organisation spatiale (F-ANN-02). */
export const entityType = pgEnum("entity_type", [
  "gov_agency",
  "private_company",
  "startup",
  "university",
  "research_lab",
  "media",
  "ngo",
  "international_org",
]);

/** Secteur d'activité (F-ANN-02). */
export const sector = pgEnum("sector", [
  "earth_observation",
  "telecom",
  "navigation",
  "exploration",
  "launch_services",
  "education",
  "media",
  "defense",
]);

/** Type d'événement (F-EVT-01). */
export const eventType = pgEnum("event_type", [
  "conference",
  "launch",
  "salon",
  "astronomical",
  "hackathon",
  "competition",
  "institutional",
  "training",
]);

/** Statut d'une revendication de fiche (F-ANN-04). */
export const claimStatus = pgEnum("claim_status", [
  "pending",
  "approved",
  "rejected",
]);

/** Origine d'un événement (F-EVT-03). */
export const publisherType = pgEnum("publisher_type", ["entity", "community"]);

/** Statut de modération d'un contenu communautaire. */
export const moderationStatus = pgEnum("moderation_status", [
  "pending",
  "approved",
  "rejected",
]);

/** Canal de notification (F-NOTIF). */
export const notificationChannel = pgEnum("notification_channel", [
  "push",
  "email",
  "in_app",
]);

/** Statut d'envoi d'une notification. */
export const notificationStatus = pgEnum("notification_status", [
  "pending",
  "sent",
  "failed",
]);

/** Plan commercial d'une entité / d'un token API. */
export const plan = pgEnum("plan", ["free", "premium", "institutional"]);

/** Type de publication (F-PUB). */
export const publicationType = pgEnum("publication_type", [
  "article",
  "press_release",
  "announcement",
  "report",
  "opinion",
  "long_article",
  "scientific",
  "photo_album",
  "video",
]);

/** Type de découverte (F-DIS). */
export const discoveryType = pgEnum("discovery_type", [
  "research",
  "innovation",
  "observation",
  "mission_result",
  "partnership",
]);

/** Domaine d'un programme spatial (F-PRG). */
export const programDomain = pgEnum("program_domain", [
  "earth_observation",
  "telecom",
  "navigation",
  "exploration",
  "education",
  "research",
  "defense",
]);

/** Statut d'un programme spatial (F-PRG). */
export const programStatus = pgEnum("program_status", [
  "planned",
  "active",
  "completed",
  "cancelled",
  "suspended",
]);

/** Statut d'une demande de contact (F-CONTACT). */
export const contactRequestStatus = pgEnum("contact_request_status", [
  "pending",
  "approved",
  "rejected",
  "cancelled",
]);

/** Type de contact ASPEX (B2B/B2G). */
export const apexContactType = pgEnum("apex_contact_type", ["b2b", "b2g"]);

/** Statut de contact ASPEX. */
export const apexContactStatus = pgEnum("apex_contact_status", [
  "pending",
  "active",
  "completed",
  "archived",
]);

/** Statut d'un matchmaking ASPEX. */
export const apexMatchmakingStatus = pgEnum("apex_matchmaking_status", [
  "planned",
  "active",
  "completed",
  "cancelled",
]);

/** Statut d'un participant ASPEX. */
export const apexParticipantStatus = pgEnum("apex_participant_status", [
  "registered",
  "confirmed",
  "cancelled",
]);

/** Cible d'une campagne ASPEX. */
export const apexCampaignTarget = pgEnum("apex_campaign_target", [
  "all_entities",
  "certified_only",
  "custom",
]);

/** Statut d'une campagne ASPEX. */
export const apexCampaignStatus = pgEnum("apex_campaign_status", [
  "draft",
  "scheduled",
  "sent",
]);

/** Statut d'un lab ASPEX. */
export const apexLabStatus = pgEnum("apex_lab_status", [
  "planned",
  "active",
  "completed",
  "cancelled",
]);

/** Rôle d'un participant lab ASPEX. */
export const apexParticipantRole = pgEnum("apex_participant_role", [
  "project",
  "investor",
]);

/** Statut d'une présentation ASPEX. */
export const apexPresentationStatus = pgEnum("apex_presentation_status", [
  "planned",
  "active",
  "completed",
  "cancelled",
]);

/** Type de demande d'entité (claim ou register). */
export const entityRequestType = pgEnum("entity_request_type", [
  "claim",
  "register",
]);
