ALTER TYPE "public"."publication_type" ADD VALUE 'long_article';--> statement-breakpoint
ALTER TYPE "public"."publication_type" ADD VALUE 'scientific';--> statement-breakpoint
ALTER TYPE "public"."publication_type" ADD VALUE 'photo_album';--> statement-breakpoint
ALTER TYPE "public"."publication_type" ADD VALUE 'video';--> statement-breakpoint
ALTER TABLE "publication" ADD COLUMN "author" text;--> statement-breakpoint
ALTER TABLE "publication" ADD COLUMN "metadata" jsonb;