-- Phase 2 : champs profil enrichis pour les entités.
-- Tous les nouveaux colonnes sont optionnels avec défaut sûr.

ALTER TABLE "entity"
  ADD COLUMN "photos" text[] DEFAULT '{}' NOT NULL,
  ADD COLUMN "expertise_domains" text[] DEFAULT '{}' NOT NULL,
  ADD COLUMN "technologies" text[] DEFAULT '{}' NOT NULL,
  ADD COLUMN "cities" text[] DEFAULT '{}' NOT NULL,
  ADD COLUMN "linkedin_url" text,
  ADD COLUMN "twitter_url" text,
  ADD COLUMN "projects" jsonb DEFAULT '[]' NOT NULL,
  ADD COLUMN "satellites" jsonb DEFAULT '[]' NOT NULL,
  ADD COLUMN "awards" text[] DEFAULT '{}' NOT NULL,
  ADD COLUMN "funding" jsonb DEFAULT '[]' NOT NULL,
  ADD COLUMN "partners" text[] DEFAULT '{}' NOT NULL;
