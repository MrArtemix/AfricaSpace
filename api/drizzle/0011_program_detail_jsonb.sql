-- Migration 0011 : Enrichissement page détail programme
-- Colonnes JSONB : objectives, impacts, analytics, technologies, documents

ALTER TABLE "program" ADD COLUMN IF NOT EXISTS "objectives"   jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE "program" ADD COLUMN IF NOT EXISTS "impacts"      jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE "program" ADD COLUMN IF NOT EXISTS "analytics"    jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE "program" ADD COLUMN IF NOT EXISTS "technologies" jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE "program" ADD COLUMN IF NOT EXISTS "documents"    jsonb NOT NULL DEFAULT '[]'::jsonb;
