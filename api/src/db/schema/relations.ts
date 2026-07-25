import { relations } from "drizzle-orm";
import {
  apexCampaign,
  apexCampaignEntity,
  apexContact,
  apexLab,
  apexLabParticipant,
  apexMatchmaking,
  apexMatchmakingParticipant,
  apexPresentation,
  auditLog,
  contactRequest,
  contentBookmark,
  contentLike,
  discovery,
  entity,
  entityClaim,
  entityFollower,
  entityRequest,
  event,
  eventNotification,
  mission,
  newsletterLog,
  nicheVersion,
  program,
  publication,
  teamMember,
} from "./business";
import { user } from "./auth";

// ─── ENTITY ──────────────────────────────────────────────────────

export const entityRelations = relations(entity, ({ many }) => ({
  missions: many(mission),
  requests: many(entityRequest),
  claims: many(entityClaim),
  events: many(event),
  nicheVersions: many(nicheVersion),
  teamMembers: many(teamMember),
  publications: many(publication),
  discoveries: many(discovery),
  programs: many(program),
  contactRequestsSent: many(contactRequest, { relationName: "senderEntity" }),
  contactRequestsReceived: many(contactRequest, { relationName: "recipientEntity" }),
  followers: many(entityFollower),
  apexContactsSource: many(apexContact, { relationName: "sourceEntity" }),
  apexContactsTarget: many(apexContact, { relationName: "targetEntity" }),
  apexMatchmakingParticipants: many(apexMatchmakingParticipant),
  apexCampaignEntities: many(apexCampaignEntity),
  apexLabParticipants: many(apexLabParticipant),
  apexPresentations: many(apexPresentation),
  eventNotifications: many(eventNotification),
}));

// ─── MISSION ─────────────────────────────────────────────────────

export const missionRelations = relations(mission, ({ one }) => ({
  entity: one(entity, {
    fields: [mission.entityId],
    references: [entity.id],
  }),
}));

// ─── ENTITY REQUEST ──────────────────────────────────────────────

export const entityRequestRelations = relations(entityRequest, ({ one }) => ({
  entity: one(entity, {
    fields: [entityRequest.entityId],
    references: [entity.id],
  }),
  reviewedByUser: one(user, {
    fields: [entityRequest.reviewedBy],
    references: [user.id],
  }),
}));

// ─── EVENT ───────────────────────────────────────────────────────

export const eventRelations = relations(event, ({ one, many }) => ({
  entity: one(entity, {
    fields: [event.entityId],
    references: [entity.id],
  }),
  notifications: many(eventNotification),
}));

// ─── NICHE VERSION ───────────────────────────────────────────────

export const nicheVersionRelations = relations(nicheVersion, ({ one }) => ({
  entity: one(entity, {
    fields: [nicheVersion.entityId],
    references: [entity.id],
  }),
}));

// ─── TEAM MEMBER ─────────────────────────────────────────────────

export const teamMemberRelations = relations(teamMember, ({ one }) => ({
  entity: one(entity, {
    fields: [teamMember.entityId],
    references: [entity.id],
  }),
}));

// ─── PUBLICATION ─────────────────────────────────────────────────

export const publicationRelations = relations(publication, ({ one }) => ({
  entity: one(entity, {
    fields: [publication.entityId],
    references: [entity.id],
  }),
  createdByUser: one(user, {
    fields: [publication.createdBy],
    references: [user.id],
  }),
}));

// ─── DISCOVERY ───────────────────────────────────────────────────

export const discoveryRelations = relations(discovery, ({ one }) => ({
  entity: one(entity, {
    fields: [discovery.entityId],
    references: [entity.id],
  }),
  createdByUser: one(user, {
    fields: [discovery.createdBy],
    references: [user.id],
  }),
}));

// ─── PROGRAM ─────────────────────────────────────────────────────

export const programRelations = relations(program, ({ one }) => ({
  entity: one(entity, {
    fields: [program.entityId],
    references: [entity.id],
  }),
  createdByUser: one(user, {
    fields: [program.createdBy],
    references: [user.id],
  }),
}));

// ─── CONTACT REQUEST ─────────────────────────────────────────────

export const contactRequestRelations = relations(contactRequest, ({ one }) => ({
  senderUser: one(user, {
    fields: [contactRequest.senderId],
    references: [user.id],
    relationName: "senderUser",
  }),
  senderEntity: one(entity, {
    fields: [contactRequest.senderEntityId],
    references: [entity.id],
    relationName: "senderEntity",
  }),
  recipientEntity: one(entity, {
    fields: [contactRequest.recipientEntityId],
    references: [entity.id],
    relationName: "recipientEntity",
  }),
  recipientUser: one(user, {
    fields: [contactRequest.recipientUserId],
    references: [user.id],
    relationName: "recipientUser",
  }),
  reviewedByUser: one(user, {
    fields: [contactRequest.reviewedBy],
    references: [user.id],
    relationName: "reviewedByUser",
  }),
}));

// ─── ENTITY FOLLOWER ─────────────────────────────────────────────

export const entityFollowerRelations = relations(entityFollower, ({ one }) => ({
  user: one(user, {
    fields: [entityFollower.userId],
    references: [user.id],
  }),
  entity: one(entity, {
    fields: [entityFollower.entityId],
    references: [entity.id],
  }),
}));

// ─── CONTENT LIKE ────────────────────────────────────────────────

export const contentLikeRelations = relations(contentLike, ({ one }) => ({
  user: one(user, {
    fields: [contentLike.userId],
    references: [user.id],
  }),
}));

// ─── CONTENT BOOKMARK ───────────────────────────────────────────

export const contentBookmarkRelations = relations(contentBookmark, ({ one }) => ({
  user: one(user, {
    fields: [contentBookmark.userId],
    references: [user.id],
  }),
}));

// ─── AUDIT LOG ───────────────────────────────────────────────────

export const auditLogRelations = relations(auditLog, ({ one }) => ({
  user: one(user, {
    fields: [auditLog.userId],
    references: [user.id],
  }),
}));

// ─── EVENT NOTIFICATION ──────────────────────────────────────────

export const eventNotificationRelations = relations(eventNotification, ({ one }) => ({
  event: one(event, {
    fields: [eventNotification.eventId],
    references: [event.id],
  }),
  entity: one(entity, {
    fields: [eventNotification.entityId],
    references: [entity.id],
  }),
}));

// ─── APEX CONTACT ────────────────────────────────────────────────

export const apexContactRelations = relations(apexContact, ({ one }) => ({
  sourceEntity: one(entity, {
    fields: [apexContact.sourceEntityId],
    references: [entity.id],
    relationName: "sourceEntity",
  }),
  targetEntity: one(entity, {
    fields: [apexContact.targetEntityId],
    references: [entity.id],
    relationName: "targetEntity",
  }),
}));

// ─── APEX MATCHMAKING ────────────────────────────────────────────

export const apexMatchmakingRelations = relations(apexMatchmaking, ({ many }) => ({
  participants: many(apexMatchmakingParticipant),
}));

// ─── APEX MATCHMAKING PARTICIPANT ────────────────────────────────

export const apexMatchmakingParticipantRelations = relations(apexMatchmakingParticipant, ({ one }) => ({
  matchmaking: one(apexMatchmaking, {
    fields: [apexMatchmakingParticipant.matchmakingId],
    references: [apexMatchmaking.id],
  }),
  entity: one(entity, {
    fields: [apexMatchmakingParticipant.entityId],
    references: [entity.id],
  }),
}));

// ─── APEX CAMPAIGN ──────────────────────────────────────────────

export const apexCampaignRelations = relations(apexCampaign, ({ many }) => ({
  campaignEntities: many(apexCampaignEntity),
}));

// ─── APEX CAMPAIGN ENTITY ────────────────────────────────────────

export const apexCampaignEntityRelations = relations(apexCampaignEntity, ({ one }) => ({
  campaign: one(apexCampaign, {
    fields: [apexCampaignEntity.campaignId],
    references: [apexCampaign.id],
  }),
  entity: one(entity, {
    fields: [apexCampaignEntity.entityId],
    references: [entity.id],
  }),
}));

// ─── APEX LAB ────────────────────────────────────────────────────

export const apexLabRelations = relations(apexLab, ({ many }) => ({
  participants: many(apexLabParticipant),
}));

// ─── APEX LAB PARTICIPANT ────────────────────────────────────────

export const apexLabParticipantRelations = relations(apexLabParticipant, ({ one }) => ({
  lab: one(apexLab, {
    fields: [apexLabParticipant.labId],
    references: [apexLab.id],
  }),
  entity: one(entity, {
    fields: [apexLabParticipant.entityId],
    references: [entity.id],
  }),
}));

// ─── APEX PRESENTATION ──────────────────────────────────────────

export const apexPresentationRelations = relations(apexPresentation, ({ one }) => ({
  entity: one(entity, {
    fields: [apexPresentation.entityId],
    references: [entity.id],
  }),
}));

// ─── NEWSLETTER LOG ──────────────────────────────────────────────

export const newsletterLogRelations = relations(newsletterLog, () => ({}));
