ALTER TABLE "entity" ADD COLUMN "photos" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "entity" ADD COLUMN "expertise_domains" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "entity" ADD COLUMN "technologies" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "entity" ADD COLUMN "cities" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "entity" ADD COLUMN "linkedin_url" text;--> statement-breakpoint
ALTER TABLE "entity" ADD COLUMN "twitter_url" text;--> statement-breakpoint
ALTER TABLE "entity" ADD COLUMN "projects" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "entity" ADD COLUMN "satellites" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "entity" ADD COLUMN "awards" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "entity" ADD COLUMN "funding" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "entity" ADD COLUMN "partners" text[] DEFAULT '{}' NOT NULL;