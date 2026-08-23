-- Migration: Enrichissement des programmes spatiaux
-- Ajout: countries[], featured sur program
-- Nouvelles tables: program_partner, program_milestone

-- 1. Colonnes supplémentaires sur program
ALTER TABLE "program" ADD COLUMN IF NOT EXISTS "countries" text[] NOT NULL DEFAULT '{}';
ALTER TABLE "program" ADD COLUMN IF NOT EXISTS "featured" boolean NOT NULL DEFAULT false;

-- 2. Table des partenaires de programme
CREATE TABLE IF NOT EXISTS "program_partner" (
	"id" text PRIMARY KEY NOT NULL,
	"program_id" text NOT NULL,
	"name" text NOT NULL,
	"acronym" text,
	"type" text NOT NULL DEFAULT 'institution',
	"country" text,
	"logo_url" text,
	"website_url" text,
	"entity_id" text,
	"sort_order" integer NOT NULL DEFAULT 0,
	"created_at" timestamp with time zone NOT NULL DEFAULT now()
);

-- 3. Table des jalons de programme
CREATE TABLE IF NOT EXISTS "program_milestone" (
	"id" text PRIMARY KEY NOT NULL,
	"program_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"date" timestamp with time zone NOT NULL,
	"achieved" boolean NOT NULL DEFAULT false,
	"icon" text NOT NULL DEFAULT 'milestone',
	"sort_order" integer NOT NULL DEFAULT 0,
	"created_at" timestamp with time zone NOT NULL DEFAULT now()
);

-- 4. Foreign keys
DO $$ BEGIN
 ALTER TABLE "program_partner" ADD CONSTRAINT "program_partner_program_id_program_id_fk"
   FOREIGN KEY ("program_id") REFERENCES "public"."program"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "program_partner" ADD CONSTRAINT "program_partner_entity_id_entity_id_fk"
   FOREIGN KEY ("entity_id") REFERENCES "public"."entity"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "program_milestone" ADD CONSTRAINT "program_milestone_program_id_program_id_fk"
   FOREIGN KEY ("program_id") REFERENCES "public"."program"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- 5. Index pour les requêtes fréquentes
CREATE INDEX IF NOT EXISTS "program_partner_program_id_idx" ON "program_partner" ("program_id");
CREATE INDEX IF NOT EXISTS "program_milestone_program_id_idx" ON "program_milestone" ("program_id");
CREATE INDEX IF NOT EXISTS "program_countries_gin_idx" ON "program" USING gin ("countries");
CREATE INDEX IF NOT EXISTS "program_featured_idx" ON "program" ("featured") WHERE featured = true;
