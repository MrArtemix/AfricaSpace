CREATE TYPE "public"."entity_request_type" AS ENUM('claim', 'register');--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "entity_request" (
	"id" text PRIMARY KEY NOT NULL,
	"type" "entity_request_type" NOT NULL,
	"entity_id" text,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"country" text,
	"entity_type" "entity_type",
	"sectors" "sector"[] DEFAULT '{}' NOT NULL,
	"full_name" text NOT NULL,
	"contact_role" text,
	"justification" text NOT NULL,
	"document_url" text,
	"status" "claim_status" DEFAULT 'pending' NOT NULL,
	"rejection_reason" text,
	"reviewed_by" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
 ALTER TABLE "entity_request" ADD CONSTRAINT "entity_request_entity_id_entity_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."entity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
 ALTER TABLE "entity_request" ADD CONSTRAINT "entity_request_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;
